"""Every API route, called with NO login, with every method. Only the routes on PUBLIC may answer; everything else must say 401/403 (or 405 for a method it does not have).
New routes are covered automatically, so a forgotten permission check shows up as a failing test."""
import re

from django.test import override_settings
from django.urls import get_resolver
from rest_framework.test import APIClient, APITestCase

# Routes that are meant to work without signing in, and the ONLY methods they may answer a stranger with.
PUBLIC = {
    "auth/health/": {"get"}, "auth/v1-health/": {"get"}, "health/": {"get"},
    "auth/register/": {"post"}, "auth/login/": {"post"}, "auth/refresh/": {"post"},   # sign-up, sign-in, token refresh
    "contact/": {"post"},                                                            # public contact form (rate limited)
    "connect/reviews/": {"get"},                                                     # public testimonials (author name only)
}
SKIP = ("admin/", "static/", "media/")


def walk(patterns, prefix=""):
    for p in patterns:
        if hasattr(p, "url_patterns"):
            yield from walk(p.url_patterns, prefix + str(p.pattern))
        else:
            yield prefix + str(p.pattern)


def concrete(route):
    if "format" in route:
        return None
    r = re.sub(r"<(?:\w+:)?\w+>", "1", route)
    r = re.sub(r"\(\?P<\w+>[^)]+\)", "1", r)
    r = r.replace("^", "").replace("$", "").replace("\\Z", "").replace("\\.", ".").replace("/?", "/")
    return None if re.search(r"[\\()\[\]?*+]", r) else "/" + r.lstrip("/")


def api_urls():
    urls = sorted({u for u in (concrete(r) for r in walk(get_resolver().url_patterns)) if u and u.startswith("/api/")})
    return [u for u in urls if not any(u.startswith(f"/api/v1/{s}") or u.startswith(f"/api/{s}") for s in SKIP)]


@override_settings(DEBUG=False, SECURE_SSL_REDIRECT=False)
class AnonymousSweepTests(APITestCase):
    def test_no_route_does_anything_for_a_stranger(self):
        client, offenders, checked = APIClient(), [], 0
        for url in api_urls():
            open_methods = next((m for route, m in PUBLIC.items() if url.endswith("/" + route.lstrip("/")) or url.endswith(route)), set())
            for method in ("get", "post", "put", "patch", "delete"):
                public = method in open_methods
                r = getattr(client, method)(url, {}, format="json", HTTP_HOST="localhost") if method != "get" else client.get(url, HTTP_HOST="localhost")
                checked += 1
                if r.status_code >= 500:
                    offenders.append(f"{method.upper()} {url} -> {r.status_code} (server error)")
                elif not public and r.status_code not in (401, 403, 404, 405, 429):
                    offenders.append(f"{method.upper()} {url} -> {r.status_code}")
        self.assertGreater(checked, 100, "the sweep found too few routes, the URL walker is broken")
        self.assertEqual(offenders, [], "Routes that answered a stranger:\n" + "\n".join(offenders))
