from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from . import net, sources

User = get_user_model()
DOAJ_ID = "a" * 32


def wiki(pid, title, extra=None):
    return {"query": {"pages": [{"pageid": pid, "index": 1, "title": title, "extract": f"{title} is a subject.", "fullurl": f"https://en.example.org/wiki/{title}", **(extra or {})}]}}


ARXIV_XML = """<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>http://arxiv.org/abs/2101.00001v2</id><published>2021-01-01T00:00:00Z</published>
<title>Deadlock   detection
 in systems</title><summary>We study deadlock.</summary><author><name>A One</name></author>
<link href="http://arxiv.org/abs/2101.00001v2" rel="alternate" type="text/html"/><link title="pdf" href="http://arxiv.org/pdf/2101.00001v2" rel="related" type="application/pdf"/></entry>
<entry><id>http://arxiv.org/abs/not-an-id</id><title>bad</title></entry></feed>"""
EVIL_XML = """<?xml version="1.0"?><!DOCTYPE lol [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;">]><feed xmlns="http://www.w3.org/2005/Atom"><entry><title>&b;</title></entry></feed>"""

FIX = {
    "arxiv.org": ARXIV_XML,
    "api.stackexchange.com/2.3/search/advanced": {"items": [{"question_id": 123, "title": "What is a &quot;mutex&quot;?", "link": "https://stackoverflow.com/q/123", "score": 10, "answer_count": 2, "owner": {"display_name": "Bob"}, "body": "<p>Explain <code>mutex</code></p>"}, {"question_id": "bad"}]},
    "api.stackexchange.com/2.3/questions/123/answers": {"items": [{"is_accepted": True, "score": 5, "owner": {"display_name": "Ann"}, "body": "<p>A mutex is a lock.</p><pre><code>lock()</code></pre>"}]},
    "api.stackexchange.com/2.3/questions/123": {"items": [{"title": "What is a mutex?", "body": "<p>Q body</p>", "link": "https://stackoverflow.com/q/123"}]},
    "api.dictionaryapi.dev": [{"word": "deadlock", "phonetic": "/ded/", "meanings": [{"partOfSpeech": "noun", "definitions": [{"definition": "A situation where no progress is possible.", "example": "The talks reached a deadlock."}]}]}],
    "api.github.com": {"items": [{"id": 1, "title": "Fix typo", "html_url": "https://github.com/o/r/issues/1", "repository_url": "https://api.github.com/repos/o/r", "labels": [{"name": "good first issue"}], "comments": 2, "body": "Please fix"}, {"id": 2, "title": "no repo"}]},
    "googleapis.com/youtube": {"items": [{"id": {"videoId": "dQw4w9WgXcQ"}, "snippet": {"title": "OS lecture", "channelTitle": "Uni", "publishedAt": "2020-05-01T00:00:00Z", "description": "desc"}}, {"id": {"videoId": "x"}}]},
    "en.wikipedia": wiki(11, "Operating system"), "en.wikibooks": wiki(22, "Operating System Design"), "en.wikiversity": wiki(33, "OS basics"),
    "api.openalex.org/works/W123": {"title": "A paper", "doi": "https://doi.org/10.1/x", "abstract_inverted_index": {"world": [1], "Hello": [0]}, "best_oa_location": {"pdf_url": "https://x.org/p.pdf"}},
    "api.openalex.org/works": {"results": [{"id": "https://openalex.org/W123", "title": "A paper", "publication_year": 2020, "authorships": [{"author": {"display_name": "A B"}}],
                               "doi": "https://doi.org/10.1/x", "best_oa_location": {"pdf_url": "http://insecure.org/p.pdf"}, "abstract_inverted_index": {"world": [1], "Hello": [0]}},
                              {"id": "https://openalex.org/../evil", "title": "bad id"}]},
    "doaj.org": {"results": [{"id": DOAJ_ID, "bibjson": {"title": "Journal article", "abstract": "Abs", "author": [{"name": "Z"}], "year": "2021", "link": [{"type": "fulltext", "url": "https://j.org/a"}]}}]},
    "gutendex.com": {"results": [{"id": 84, "title": "Frankenstein", "authors": [{"name": "Shelley, Mary"}], "subjects": ["Science fiction"],
                                  "formats": {"text/html": "https://www.gutenberg.org/ebooks/84.html.images", "application/epub+zip": "https://www.gutenberg.org/ebooks/84.epub.images"}}]},
    "openlibrary.org": {"docs": [{"key": "/works/OL1W", "title": "Physics", "author_name": ["N"], "first_publish_year": 1999, "ia": ["physics00xx"]}]},
}


class FakeNet:
    def __init__(self, fail=()):
        self.calls, self.fail, self.params = [], fail, []

    def __call__(self, url, params=None, **kw):
        self.calls.append(url); self.params.append(params or {})
        if any(f in url for f in self.fail):
            raise ConnectionError("down")
        key = next((k for k in sorted(FIX, key=len, reverse=True) if k in url), None)
        if key is None:
            raise AssertionError(f"unexpected url {url}")
        if "w/api.php" in url and params and "pageids" in params:
            pid = int(params["pageids"])
            return {"query": {"pages": [{"pageid": pid, "title": "Operating system", "extract": "Full text of the article. " * 5, "fullurl": "https://en.wikipedia.org/wiki/Operating_system"}]}}
        return FIX[key]


class LibraryTests(APITestCase):
    def setUp(self):
        cache.clear(); net.reset_breakers()
        self.user = User.objects.create_user("lib", email="lib@x.com", password="pw12345678")
        self.client.force_authenticate(self.user)

    def search(self, net, **params):
        with patch("library.sources._get", net):
            return self.client.get("/api/v1/library/search/", params)

    def test_requires_login(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/v1/library/search/?q=os").status_code, 401)

    def test_validation(self):
        self.assertEqual(self.client.get("/api/v1/library/search/").status_code, 400)
        self.assertEqual(self.client.get("/api/v1/library/search/?q=os&type=bogus").status_code, 400)
        self.assertEqual(self.client.get("/api/v1/library/search/?q=" + "a" * 200).status_code, 400)

    def test_type_routes_to_the_right_sources(self):
        net = FakeNet(); r = self.search(net, q="operating systems", type="notes")
        self.assertEqual({i["source"] for i in r.data["results"]}, {"wikipedia", "wikiversity"})
        self.assertTrue(all(i["kind"] == "notes" and i["license"].startswith("CC BY-SA") for i in r.data["results"]))
        r = self.search(FakeNet(), q="operating systems", type="paper")
        self.assertEqual({i["source"] for i in r.data["results"]}, {"openalex", "doaj", "arxiv"})
        r = self.search(FakeNet(), q="operating systems", type="textbook")
        self.assertEqual({i["source"] for i in r.data["results"]}, {"wikibooks", "gutenberg", "openlibrary"})

    def test_all_types_interleave_every_source(self):
        r = self.search(FakeNet(), q="operating systems", type="all")
        self.assertEqual({i["source"] for i in r.data["results"]}, {n for n in sources.TYPES["all"] if sources.enabled(n)})
        self.assertNotIn("youtube", {i["source"] for i in r.data["results"]})  # needs a key
        self.assertEqual(r.data["errors"], [])

    def test_one_source_down_does_not_break_the_rest(self):
        r = self.search(FakeNet(fail=("openalex",)), q="physics", type="paper")
        self.assertEqual(r.status_code, 200)
        self.assertEqual({i["source"] for i in r.data["results"]}, {"doaj", "arxiv"})
        self.assertEqual(r.data["errors"], [{"source": "openalex", "message": "Source unavailable right now."}])

    def test_subject_is_combined_with_query_and_results_are_cached(self):
        net = FakeNet(); r = self.search(net, q="scheduling", subject="Operating Systems", type="notes")
        self.assertEqual(r.data["query"], "Operating Systems scheduling")
        first_calls = len(net.calls)
        r2 = self.search(net, q="scheduling", subject="Operating Systems", type="notes")
        self.assertEqual((len(net.calls), r2.data["cached_sources"]), (first_calls, 2))
        self.assertEqual(r2.data["results"], r.data["results"])

    def test_unsafe_data_is_cleaned(self):
        r = self.search(FakeNet(), q="paper", type="paper")
        oa = next(i for i in r.data["results"] if i["source"] == "openalex")
        self.assertEqual(oa["pdf_url"], "")                       # http link dropped
        self.assertEqual(oa["snippet"], "Hello world")             # inverted index rebuilt in order
        self.assertEqual(len([i for i in r.data["results"] if i["source"] == "openalex"]), 1)  # malformed id skipped

    def test_content_for_wikipedia_openalex_and_cache(self):
        net = FakeNet()
        with patch("library.sources._get", net):
            r = self.client.get("/api/v1/library/content/?source=wikipedia&ref=11")
            self.assertEqual(r.status_code, 200); self.assertIn("Full text", r.data["text"]); self.assertEqual(r.data["license"], "CC BY-SA 4.0"); self.assertFalse(r.data["cached"])
            n = len(net.calls)
            self.assertTrue(self.client.get("/api/v1/library/content/?source=wikipedia&ref=11").data["cached"])
            self.assertEqual(len(net.calls), n)
            r = self.client.get("/api/v1/library/content/?source=openalex&ref=W123")
            self.assertEqual(r.data["text"], "Hello world"); self.assertEqual(r.data["links"][0]["label"], "Download PDF")

    def test_content_rejects_bad_ids_and_unknown_sources_and_unreadable_sources(self):
        for q in ("source=wikipedia&ref=../../etc", "source=nope&ref=1", "source=openalex&ref=W1;DROP", "source=wikipedia&ref="):
            self.assertEqual(self.client.get(f"/api/v1/library/content/?{q}").status_code, 400, q)
        r = self.client.get("/api/v1/library/content/?source=gutenberg&ref=84")
        self.assertEqual((r.status_code, r.data["readable"]), (200, False))

    def test_source_error_on_content_is_a_clean_502(self):
        with patch("library.sources._get", FakeNet(fail=("w/api.php",))):
            self.assertEqual(self.client.get("/api/v1/library/content/?source=wikibooks&ref=22").status_code, 502)


class NewSourceTests(APITestCase):
    def setUp(self):
        cache.clear(); net.reset_breakers()
        self.client.force_authenticate(User.objects.create_user("ns", email="ns@x.com", password="pw12345678"))

    def get(self, net_fake, path, **params):
        with patch("library.sources._get", net_fake):
            return self.client.get(path, params)

    def test_arxiv_parsing_normalises_and_skips_bad_ids(self):
        r = self.get(FakeNet(), "/api/v1/library/search/", q="deadlock", type="paper")
        a = next(i for i in r.data["results"] if i["source"] == "arxiv")
        self.assertEqual((a["id"], a["title"], a["year"], a["pdf_url"]), ("arxiv:2101.00001", "Deadlock detection in systems", 2021, "https://arxiv.org/pdf/2101.00001v2"))
        self.assertEqual(len([i for i in r.data["results"] if i["source"] == "arxiv"]), 1)

    def test_malicious_xml_is_refused_not_expanded(self):
        fake = FakeNet(); FIX_BAK = dict(FIX)
        try:
            FIX["arxiv.org"] = EVIL_XML
            r = self.get(fake, "/api/v1/library/search/", q="x y", type="paper")
        finally:
            FIX.clear(); FIX.update(FIX_BAK)
        self.assertEqual(r.status_code, 200)
        self.assertEqual([e["source"] for e in r.data["errors"]], ["arxiv"])

    def test_stackexchange_search_reader_and_site_choice(self):
        net_ = FakeNet(); r = self.get(net_, "/api/v1/library/search/", q="mutex", type="qa")
        it = r.data["results"][0]
        self.assertEqual((it["id"], it["title"], it["license"]), ("stackexchange:stackoverflow.123", 'What is a "mutex"?', "CC BY-SA (Stack Exchange)"))
        self.assertEqual(len(r.data["results"]), 1)  # malformed question id skipped
        self.assertEqual(net_.params[0]["site"], "stackoverflow")
        self.assertEqual(self.get(FakeNet(), "/api/v1/library/search/", q="integral of x", subject="calculus", type="qa").data["site"], "math")
        c = self.get(FakeNet(), "/api/v1/library/content/", source="stackexchange", ref="stackoverflow.123")
        self.assertIn("ACCEPTED ANSWER", c.data["text"]); self.assertIn("```", c.data["text"]); self.assertIn("by Ann", c.data["text"])
        self.assertEqual(self.get(FakeNet(), "/api/v1/library/content/", source="stackexchange", ref="evil.site.1").status_code, 400)

    def test_dictionary_single_word_only_and_404_is_empty_not_error(self):
        r = self.get(FakeNet(), "/api/v1/library/search/", q="deadlock", type="define")
        self.assertEqual((r.data["results"][0]["title"], r.data["errors"]), ("deadlock", []))
        c = self.get(FakeNet(), "/api/v1/library/content/", source="dictionary", ref="deadlock")
        self.assertIn("(noun)", c.data["text"]); self.assertIn("e.g. The talks reached a deadlock.", c.data["text"])
        r = self.get(FakeNet(), "/api/v1/library/search/", q="two words here", type="define")
        self.assertEqual((r.data["results"], r.data["errors"]), ([], []))

    def test_github_issues_map_language_and_skip_malformed(self):
        net_ = FakeNet(); r = self.get(net_, "/api/v1/library/search/", q="python web scraping", type="opensource")
        self.assertEqual(len(r.data["results"]), 1)
        it = r.data["results"][0]
        self.assertEqual((it["authors"], it["kind"], it["readable"]), ("o/r", "opensource", False))
        self.assertIn("language:python", net_.params[0]["q"]); self.assertIn('label:"good first issue"', net_.params[0]["q"])
        self.assertNotIn("python", net_.params[0]["q"].replace("language:python", ""))

    @override_settings(YOUTUBE_API_KEY="")
    def test_video_source_is_off_without_a_key_and_says_how_to_enable_it(self):
        r = self.get(FakeNet(), "/api/v1/library/search/", q="operating systems", type="video")
        self.assertEqual((r.status_code, r.data["results"], r.data["errors"]), (200, [], []))
        self.assertEqual((r.data["disabled"][0]["source"], r.data["disabled"][0]["needs"]), ("youtube", "YOUTUBE_API_KEY"))
        self.assertEqual(self.get(FakeNet(), "/api/v1/library/content/", source="youtube", ref="dQw4w9WgXcQ").status_code, 400)

    @override_settings(YOUTUBE_API_KEY="SUPER-SECRET-KEY-123")
    def test_video_with_key_works_and_the_key_never_reaches_the_browser(self):
        net_ = FakeNet(); r = self.get(net_, "/api/v1/library/search/", q="operating systems", type="video")
        self.assertEqual(r.data["results"][0]["id"], "youtube:dQw4w9WgXcQ")
        self.assertEqual(len(r.data["results"]), 1)
        self.assertEqual(net_.params[0]["key"], "SUPER-SECRET-KEY-123")  # used server-side...
        c = self.get(FakeNet(), "/api/v1/library/content/", source="youtube", ref="dQw4w9WgXcQ")
        self.assertEqual(c.data["embed_url"], "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ")
        s = self.client.get("/api/v1/library/sources/")
        for resp in (r, c, s):
            self.assertNotIn("SUPER-SECRET-KEY-123", resp.content.decode())  # ...and never returned

    def test_sources_endpoint_lists_status_and_hides_key_values(self):
        d = self.client.get("/api/v1/library/sources/").data
        yt = next(x for x in d["sources"] if x["source"] == "youtube")
        self.assertEqual((yt["enabled"], yt["needs_key"]), (False, "YOUTUBE_API_KEY"))
        self.assertTrue(all("configured" in k and "env" in k for k in d["optional_keys"]))

    def test_older_cached_answer_is_served_when_the_source_goes_down(self):
        with override_settings(LIBRARY_CACHE_SECONDS=-10):  # cached, but immediately "stale"
            self.get(FakeNet(), "/api/v1/library/search/", q="deadlock", type="paper")
        r = self.get(FakeNet(fail=("openalex", "doaj", "arxiv")), "/api/v1/library/search/", q="deadlock", type="paper")
        self.assertEqual(sorted(r.data["stale_sources"]), ["arxiv", "doaj", "openalex"])
        self.assertEqual((r.data["errors"], len(r.data["results"]) >= 3), ([], True))

    def test_content_falls_back_to_stale_cache_too(self):
        with override_settings(LIBRARY_CACHE_SECONDS=-10):
            self.get(FakeNet(), "/api/v1/library/content/", source="wikipedia", ref="11")
        r = self.get(FakeNet(fail=("w/api.php",)), "/api/v1/library/content/", source="wikipedia", ref="11")
        self.assertEqual((r.status_code, r.data["stale"]), (200, True))


class RateLimitTests(APITestCase):
    """The per-feature limits declared on the views must really be enforced (they silently were not)."""

    def setUp(self):
        cache.clear(); net.reset_breakers()
        self.client.force_authenticate(User.objects.create_user("rl", email="rl@x.com", password="pw12345678"))

    def test_library_search_is_limited_to_40_a_minute_per_student_then_recovers_per_user(self):
        with patch("library.sources._get", FakeNet()):
            codes = [self.client.get("/api/v1/library/search/?q=deadlock&type=define").status_code for _ in range(42)]
        self.assertEqual((codes[:40].count(200), codes[40:]), (40, [429, 429]))
        self.client.force_authenticate(User.objects.create_user("rl2", email="rl2@x.com", password="pw12345678"))
        with patch("library.sources._get", FakeNet()):
            self.assertEqual(self.client.get("/api/v1/library/search/?q=deadlock&type=define").status_code, 200)  # another student is unaffected

    def test_jobs_share_the_library_limit(self):
        with patch("library.net.fetch", lambda *a, **k: {"jobs": [], "data": []}):
            codes = [self.client.get("/api/v1/library/jobs/?q=x").status_code for _ in range(41)]
        self.assertEqual(codes[-1], 429)
