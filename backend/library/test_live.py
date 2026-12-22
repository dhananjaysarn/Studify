"""Live cards: freshness, expiry, duplicates, skill matching, internship filter and skills-in-demand counted from real postings."""
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase

from . import live, net

NOW = datetime(2026, 12, 19, tzinfo=timezone.utc)
day = lambda n: (NOW - timedelta(days=n)).date().isoformat()  # noqa: E731


def card(title, org="Acme", posted=None, summary="", tags=None, badge="", kind="job"):
    return live._card(kind, "Test", title + org, title, org, "Remote", "https://x.org/" + title.replace(" ", ""), posted if posted is not None else day(1), summary, tags, "", badge)


class FinishTests(APITestCase):
    def test_matches_skills_ranks_by_match_then_freshness_and_drops_old_and_duplicates(self):
        cards = [card("React developer", summary="We use React and TypeScript", posted=day(10)), card("React developer", summary="duplicate"), card("Sales exec", posted=day(1)),
                 card("Python intern", summary="Django, SQL", posted=day(3)), card("Ancient job", posted=day(120))]
        out = live.finish("jobs", cards, "", ["react", "django"], now=NOW)
        self.assertEqual([c["title"] for c in out], ["Python intern", "React developer", "Sales exec"])  # tie at 50% -> the fresher one first; old + duplicate removed
        self.assertEqual(out[0]["matched"], ["django"])
        self.assertEqual(out[1]["fresh"], "recent")
        self.assertEqual(out[2]["match"], 0)

    def test_without_skills_there_is_no_fake_match_score(self):
        self.assertIsNone(live.finish("jobs", [card("Dev")], "", [], now=NOW)[0]["match"])

    def test_c_plus_plus_is_not_confused_with_c(self):
        out = live.finish("jobs", [card("Engineer", summary="Modern C++ and Rust")], "", ["c", "c++"], now=NOW)
        self.assertEqual(out[0]["matched"], ["c++"])

    def test_internships_keep_only_internship_roles(self):
        out = live.finish("internships", [card("Software Engineering Intern"), card("Staff Engineer"), card("Role", badge="internship")], "", [], now=NOW)
        self.assertEqual(sorted(c["title"] for c in out), ["Role", "Software Engineering Intern"])

    def test_skills_in_demand_is_counted_from_postings(self):
        cards = [card("A", summary="python and sql"), card("B", summary="Python, docker"), card("C", summary="figma")]
        out = live.skills_in_demand(cards, ["Python"], "")
        python = next(c for c in out if c["id"] == "skill:python")
        self.assertIn("2 of 3", python["summary"]); self.assertEqual(python["badge"], "you have this")
        self.assertEqual(next(c for c in out if c["id"] == "skill:docker")["badge"], "skill gap")


class LiveEndpointTests(APITestCase):
    def setUp(self):
        cache.clear(); net.reset_breakers()
        self.client.force_authenticate(get_user_model().objects.create_user("lv", email="lv@x.com", password="pw12345678"))

    def fake(self, name, url, params=None, **kw):
        if "remotive" in url:
            return {"jobs": [{"id": 1, "title": "React Intern", "company_name": "Co", "url": "https://r.io/1", "publication_date": datetime.now(timezone.utc).isoformat(), "description": "<p>React and CSS</p>", "tags": ["react"], "category": "Dev"}]}
        if "arbeitnow" in url:
            raise ConnectionError("down")
        if "themuse" in url:
            return {"results": []}
        if "coursera" in url:
            return {"elements": [{"slug": "python-basics", "name": "Python Basics", "description": "<b>Learn</b> python", "workload": "4 hours"}, {"slug": "../evil", "name": "bad"}]}
        raise AssertionError(url)

    def get(self, **params):
        with patch("library.net.fetch", self.fake):
            return self.client.get("/api/v1/library/live/", params)

    def test_internships_are_matched_and_a_down_source_is_reported_not_fatal(self):
        r = self.get(kind="internships", q="react", skills="react,css").json()
        self.assertEqual(r["results"][0]["title"], "React Intern")
        self.assertEqual(r["results"][0]["match"], 100); self.assertEqual(r["results"][0]["fresh"], "new")
        self.assertEqual([e["source"] for e in r["errors"]], ["arbeitnow"]); self.assertTrue(r["personalised"])

    def test_courses_only_accept_safe_slugs(self):
        r = self.get(kind="courses", q="python").json()
        self.assertEqual([c["url"] for c in r["results"]], ["https://www.coursera.org/learn/python-basics"])

    def test_skills_kind_and_bad_kind(self):
        self.assertEqual(self.get(kind="skills", q="react", skills="react").json()["results"][0]["badge"], "you have this")
        self.assertEqual(self.get(kind="nope").status_code, 400)

    def test_login_required(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/v1/library/live/?kind=jobs").status_code, 401)


class TrackerTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user("tr", email="tr@x.com", password="pw12345678")
        self.client.force_authenticate(self.user)

    def entry(self, **kw):
        return {"item": {"id": "a", "title": "React Intern", "url": "https://x.org/1", "tags": ["react"], "match": 80, "evil": "<script>"}, "feed": "jobs", "status": "Applied", "updated": 1_800_000_000_000, **kw}

    def test_saves_updates_in_place_and_reads_back_on_another_device(self):
        r = self.client.put("/api/v1/library/tracker/", {"saved": {"a": self.entry()}}, format="json")
        self.assertEqual(r.status_code, 200); self.assertNotIn("evil", r.json()["saved"]["a"]["item"])
        self.client.put("/api/v1/library/tracker/", {"saved": {"a": self.entry(status="Offer")}}, format="json")
        got = self.client.get("/api/v1/library/tracker/").json()["saved"]
        self.assertEqual(got["a"]["status"], "Offer")
        from storage import docstore
        self.assertEqual(len(docstore.find(self.user.id, "live_tracker")), 1)  # updated, not duplicated

    def test_each_student_only_sees_their_own(self):
        self.client.put("/api/v1/library/tracker/", {"saved": {"a": self.entry()}}, format="json")
        self.client.force_authenticate(get_user_model().objects.create_user("tr2", email="tr2@x.com", password="pw12345678"))
        self.assertEqual(self.client.get("/api/v1/library/tracker/").json()["saved"], {})

    def test_bad_input_is_skipped_never_stored(self):
        bad = {"a": self.entry(), "b": {"item": {"title": "x", "url": "javascript:alert(1)"}}, "c": "nope", "../x": self.entry(), "d": self.entry(status="Hacked")}
        saved = self.client.put("/api/v1/library/tracker/", {"saved": bad}, format="json").json()["saved"]
        self.assertEqual(sorted(saved), ["a", "d"]); self.assertEqual(saved["d"]["status"], "Saved")
        self.assertEqual(self.client.put("/api/v1/library/tracker/", {"saved": "junk"}, format="json").json()["saved"], {})

    def test_old_removed_markers_are_dropped_and_size_is_capped(self):
        now = 1_800_000_000_000
        out = live.clean_tracker({"old": self.entry(removed=True, updated=now - 40 * 86_400_000), "new": self.entry(removed=True, updated=now - 1000)}, now)
        self.assertEqual(list(out), ["new"])
        many = {f"k{i}": self.entry(updated=now - i) for i in range(300)}
        self.assertEqual(len(live.clean_tracker(many, now)), live.MAX_TRACKED)
