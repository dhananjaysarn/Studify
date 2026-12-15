import json
import logging
import os
import unittest
from io import StringIO
from unittest.mock import patch

import requests
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APITestCase

from . import jobs, net, sources
from .tests import FIX, FakeNet

User = get_user_model()


class Resp:
    def __init__(self, status=200, body=b"{}", headers=None):
        self.status_code, self.headers = status, headers or {}
        self.raw = type("R", (), {"read": lambda _s, n, decode_content=True: body[:n]})()

    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError("boom")


class NetTests(SimpleTestCase):
    def setUp(self):
        net.reset_breakers()
        p = patch("library.net.time.sleep"); self.sleep = p.start(); self.addCleanup(p.stop)

    def test_retries_server_errors_then_succeeds(self):
        with patch("library.net.requests.get", side_effect=[Resp(500), Resp(503), Resp(200, b'{"ok": 1}')]) as g:
            self.assertEqual(net.fetch("s", "https://x.org"), {"ok": 1})
        self.assertEqual(g.call_count, 3)

    def test_rate_limit_waits_for_retry_after(self):
        with patch("library.net.requests.get", side_effect=[Resp(429, headers={"Retry-After": "2"}), Resp(200, b"{}")]):
            net.fetch("s", "https://x.org")
        self.sleep.assert_any_call(2.0)

    def test_404_can_mean_no_results(self):
        with patch("library.net.requests.get", return_value=Resp(404)):
            self.assertIsNone(net.fetch("s", "https://x.org", empty_on=(404,)))

    def test_circuit_breaker_pauses_a_failing_source_then_recovers(self):
        with patch("library.net.requests.get", side_effect=requests.ConnectionError("down")) as g:
            for _ in range(3):
                with self.assertRaises(net.SourceDown):
                    net.fetch("flaky", "https://x.org", retries=0)
            n = g.call_count
            with self.assertRaises(net.SourceDown) as c:
                net.fetch("flaky", "https://x.org")
            self.assertEqual((str(c.exception), g.call_count, net.status("flaky")), ("paused", n, "paused"))  # no request made
        net.reset_breakers()
        with patch("library.net.requests.get", return_value=Resp(200, b"{}")):
            self.assertEqual(net.fetch("flaky", "https://x.org"), {})

    def test_other_sources_are_not_affected_by_one_breaker(self):
        with patch("library.net.requests.get", side_effect=requests.ConnectionError("down")):
            for _ in range(3):
                with self.assertRaises(net.SourceDown):
                    net.fetch("a", "https://x.org", retries=0)
        with patch("library.net.requests.get", return_value=Resp(200, b'{"b": 1}')):
            self.assertEqual(net.fetch("b", "https://x.org"), {"b": 1})

    def test_oversized_and_invalid_payloads_are_rejected(self):
        with patch("library.net.requests.get", return_value=Resp(200, b"x" * (net.MAX_BYTES + 5))):
            with self.assertRaises(net.SourceDown):
                net.fetch("s", "https://x.org")
        with patch("library.net.requests.get", return_value=Resp(200, b"<html>not json")):
            with self.assertRaises(net.SourceDown):
                net.fetch("t", "https://x.org", retries=0)

    def test_api_keys_never_appear_in_errors_or_logs(self):
        err = requests.ConnectionError("HTTPSConnectionPool ... /search?key=TOP-SECRET-KEY&q=x")
        with self.assertLogs("library.net", level=logging.WARNING) as logs, patch("library.net.requests.get", side_effect=err):
            with self.assertRaises(net.SourceDown) as c:
                net.fetch("s", "https://x.org", {"key": "TOP-SECRET-KEY"}, retries=0)
        self.assertNotIn("TOP-SECRET-KEY", str(c.exception)); self.assertNotIn("TOP-SECRET-KEY", "\n".join(logs.output))


JOBS = {
    "remotive": {"jobs": [{"id": 1, "title": "React Intern", "company_name": "A", "candidate_required_location": "Worldwide", "url": "https://remotive.com/1", "publication_date": "2026-11-20T10:00:00", "category": "Software"},
                          {"id": 2, "title": "Insecure", "company_name": "B", "url": "http://insecure.com/2", "publication_date": "2026-11-10T00:00:00"}]},
    "arbeitnow": {"data": [{"slug": "dev-1", "title": "React Developer", "company_name": "C", "location": "Berlin", "url": "https://arbeitnow.com/1", "created_at": 1763600000, "tags": ["react"]}, {"slug": "x", "title": "Chef", "tags": ["kitchen"], "url": "https://a.b/x"}]},
    "adzuna": {"results": [{"id": "9", "title": "Junior React Dev", "company": {"display_name": "D"}, "location": {"display_name": "Pune"}, "redirect_url": "https://adzuna.in/9", "created": "2026-11-25T00:00:00Z", "category": {"label": "IT Jobs"}}]},
}


def fake_fetch(name, url, params=None, **kw):
    if name == "remotive" and kw.get("fail"):
        raise net.SourceDown("x")
    return JOBS[name]


class JobsTests(APITestCase):
    def setUp(self):
        from django.core.cache import cache; cache.clear(); net.reset_breakers()
        self.client.force_authenticate(User.objects.create_user("jb", email="jb@x.com", password="pw12345678"))

    def test_merges_boards_newest_first_filters_and_drops_insecure_links(self):
        with patch("library.net.fetch", fake_fetch):
            r = self.client.get("/api/v1/library/jobs/", {"q": "react"})
        self.assertEqual(r.data["boards"], ["remotive", "arbeitnow"])  # Adzuna needs keys
        titles = [j["title"] for j in r.data["results"]]
        self.assertEqual(titles[0], "React Intern"); self.assertNotIn("Chef", titles)
        self.assertEqual(next(j for j in r.data["results"] if j["title"] == "Insecure")["url"], "")
        self.assertTrue(r.data["results"] == sorted(r.data["results"], key=lambda j: j["posted"], reverse=True))

    @override_settings(ADZUNA_APP_ID="appid", ADZUNA_APP_KEY="ADZUNA-SECRET")
    def test_adzuna_is_used_when_keys_exist_and_keys_stay_server_side(self):
        seen = {}
        def f(name, url, params=None, **kw):
            seen[name] = params; return JOBS[name]
        with patch("library.net.fetch", f):
            r = self.client.get("/api/v1/library/jobs/", {"q": "react", "country": "in"})
        self.assertIn("adzuna", r.data["boards"]); self.assertEqual(seen["adzuna"]["app_key"], "ADZUNA-SECRET")
        self.assertNotIn("ADZUNA-SECRET", r.content.decode())
        self.assertIn("Pune", [j["location"] for j in r.data["results"]])

    def test_one_board_down_still_returns_the_others(self):
        def f(name, url, params=None, **kw):
            if name == "remotive": raise net.SourceDown("x")
            return JOBS[name]
        with patch("library.net.fetch", f):
            r = self.client.get("/api/v1/library/jobs/", {"q": "react"})
        self.assertEqual(([e["source"] for e in r.data["errors"]], len(r.data["results"]) > 0), (["remotive"], True))

    def test_requires_login_and_validates_length(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/v1/library/jobs/?q=x").status_code, 401)
        self.client.force_authenticate(User.objects.get(username="jb"))
        self.assertEqual(self.client.get("/api/v1/library/jobs/?q=" + "a" * 100).status_code, 400)


class SelfTestCommandTests(APITestCase):
    def setUp(self):
        net.reset_breakers()

    def run_cmd(self, fake):
        out = StringIO()
        def f(name, url, params=None, **kw):  # route the library's real call path through fixtures
            return fake(url, params, **kw)
        try:
            with patch("library.net.fetch", f):
                call_command("check_library_sources", stdout=out)
            code = 0
        except SystemExit as e:
            code = e.code
        return code, out.getvalue()

    def test_passes_when_every_enabled_source_returns_usable_data(self):
        code, text = self.run_cmd(FakeNet())
        self.assertEqual(code, 0, text)
        self.assertIn("PASS     arxiv", text); self.assertRegex(text, r"SKIPPED\s+youtube"); self.assertIn("0 failed", text)

    def test_reports_the_raw_shape_when_an_api_changes(self):
        class Changed(FakeNet):
            def __call__(self, url, params=None, **kw):
                return {"unexpected": "shape", "data": []} if "doaj.org" in url else super().__call__(url, params, **kw)
        code, text = self.run_cmd(Changed())
        self.assertEqual(code, 1)
        self.assertIn("FAIL     doaj", text); self.assertIn("object keys ['data', 'unexpected']", text)


@unittest.skipUnless(os.environ.get("LIVE_TESTS"), "set LIVE_TESTS=1 to run tests that use the real internet")
class LiveInternetTests(SimpleTestCase):
    """These really call the public APIs (no mocks). They need internet access from the machine running the tests."""

    def setUp(self):
        net.reset_breakers()

    def test_github_good_first_issues_live(self):
        items = sources.SOURCES["github"]["search"]("python", 5)
        self.assertGreaterEqual(len(items), 1)
        self.assertTrue(all(i["title"] and i["url"].startswith("https://github.com/") and "/" in i["authors"] for i in items))

    def test_every_keyless_source_live(self):
        for name in ("wikipedia", "wikibooks", "wikiversity", "openalex", "doaj", "arxiv", "gutenberg", "openlibrary", "stackexchange", "dictionary", "github"):
            q = {"gutenberg": "frankenstein", "openlibrary": "physics", "dictionary": "deadlock", "github": "python"}.get(name, "operating system")
            items = sources.SOURCES[name]["search"](q, 3)
            self.assertTrue(items and all(i["title"] and i["url"] for i in items), f"{name} returned nothing usable")
