import hashlib
import random
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone as dt_tz

import requests
from django.conf import settings
from django.core.cache import cache
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from storage import docstore

from . import jobs, live, net, sources
import re

STALE_DAYS = 7  # how long a cached answer may still be shown if the source is down


def _fresh(doc) -> bool:
    try:
        return datetime.fromisoformat(doc["data"]["fresh_until"]) > timezone.now()
    except (KeyError, ValueError, TypeError):
        return False


def _store(key, payload, fresh_seconds):
    docstore.put(None, "library_cache", {**payload, "fresh_until": (timezone.now() + timedelta(seconds=fresh_seconds)).isoformat()}, key=key, ttl_seconds=STALE_DAYS * 86400)
    if random.random() < 0.05:
        docstore.purge_expired()


def _h(*parts) -> str:
    return hashlib.sha1("|".join(parts).encode()).hexdigest()


def _why(name: str) -> str:
    return "Temporarily paused after repeated failures. Trying again soon." if net.breaker_open(name) else "Source unavailable right now."


class SearchView(APIView):
    throttle_scope = "library"

    def get(self, request):
        p = request.query_params
        q, subject, typ = p.get("q", "").strip(), p.get("subject", "").strip(), p.get("type", "all")
        if typ not in sources.TYPES:
            return Response({"message": "Unknown type."}, status=status.HTTP_400_BAD_REQUEST)
        query = f"{subject} {q}".strip() if typ != "define" else (q or subject)
        if len(query) < 2 or len(query) > 120:
            return Response({"message": "Enter a subject or topic (2-120 characters)."}, status=status.HTTP_400_BAD_REQUEST)
        site = sources.pick_site(query, p.get("site", ""))
        names = [n for n in sources.TYPES[typ] if sources.enabled(n)]
        disabled = [{"source": n, "label": sources.META[n][0], "needs": sources.META[n][1], "signup_url": sources.META[n][2]} for n in sources.TYPES[typ] if not sources.enabled(n)]
        results, stale, errors, cached, misses, stale_data = {}, [], [], 0, [], {}
        for name in names:  # cache reads stay on this thread (database access)
            key = f"s:{name}:{_h(query.lower(), site if name == 'stackexchange' else '')}"
            hit = docstore.get_by_key(None, "library_cache", key)
            if hit and _fresh(hit):
                results[name] = hit["data"]["items"]; cached += 1
            else:
                misses.append((name, key)); 
                if hit:
                    stale_data[name] = hit["data"]["items"]

        def run(arg):
            name, _ = arg
            try:
                fn = sources.SOURCES[name]["search"]
                return name, (fn(query, 6, site) if name == "stackexchange" else fn(query, 6)), None
            except Exception:  # noqa: BLE001 - one source being down must not break the rest
                return name, None, True

        if misses:
            with ThreadPoolExecutor(max_workers=len(misses)) as pool:
                for (name, key), (_, items, err) in zip(misses, pool.map(run, misses)):
                    if not err:
                        results[name] = items; _store(key, {"items": items}, settings.LIBRARY_CACHE_SECONDS)
                    elif name in stale_data:
                        results[name] = stale_data[name]; stale.append(name)  # better an older answer than none
                    else:
                        errors.append({"source": name, "message": _why(name)})
        merged, i = [], 0
        lists = [results[n] for n in names if results.get(n)]
        while any(i < len(l) for l in lists):  # interleave so every source is represented
            merged += [l[i] for l in lists if i < len(l)]
            i += 1
        return Response({"results": merged, "errors": errors, "stale_sources": stale, "disabled": disabled, "cached_sources": cached, "query": query, "type": typ, "site": site if "stackexchange" in names else None})


class ContentView(APIView):
    throttle_scope = "library"

    def get(self, request):
        name, ref = request.query_params.get("source", ""), request.query_params.get("ref", "")
        src = sources.SOURCES.get(name)
        if not src or not re.fullmatch(src["ref"], ref) or not sources.enabled(name):
            return Response({"message": "Unknown source or id."}, status=status.HTTP_400_BAD_REQUEST)
        if src["content"] is None:
            return Response({"message": "This source can't be read inside Studify. Use its link.", "readable": False})
        key = f"c:{name}:{ref}"
        hit = docstore.get_by_key(None, "library_cache", key)
        if hit and _fresh(hit):
            return Response({**{k: v for k, v in hit["data"].items() if k != "fresh_until"}, "cached": True})
        try:
            data = src["content"](ref)
        except Exception:  # noqa: BLE001
            if hit:
                return Response({**{k: v for k, v in hit["data"].items() if k != "fresh_until"}, "cached": True, "stale": True})
            return Response({"message": "The source is unavailable right now. Try again shortly."}, status=status.HTTP_502_BAD_GATEWAY)
        _store(key, data, settings.LIBRARY_CACHE_SECONDS * 7)
        return Response({**data, "cached": False})


class SourcesView(APIView):
    """Which sources are on, which need a free key (and where to get it), and which are paused. Never returns key values."""

    def get(self, request):
        rows = [{"source": n, "label": sources.META[n][0], "kind": s["kind"], "enabled": sources.enabled(n), "needs_key": sources.META[n][1], "signup_url": sources.META[n][2], "status": net.status(n)} for n, s in sources.SOURCES.items()]
        optional = [{"env": k, "benefit": v[0], "signup_url": v[1], "configured": bool(getattr(settings, k, ""))} for k, v in sources.OPTIONAL_KEYS.items()]
        return Response({"sources": rows, "optional_keys": optional})


class HackathonsView(APIView):
    """Devpost does not allow browsers to call it from other sites, so the server fetches it and caches it for 10 minutes."""
    throttle_scope = "library"

    def get(self, request):
        q = request.query_params.get("q", "").strip()[:80]
        key = f"hackathons:{_h(q.lower())}"
        items = cache.get(key)
        if items is None:
            try:
                r = requests.get("https://devpost.com/api/hackathons", timeout=8, headers={"Accept": "application/json"},
                                 params=[("status[]", "open"), ("status[]", "upcoming"), ("order_by", "deadline"), ("per_page", "30"), ("search", q)])
                r.raise_for_status()
                items = r.json()["hackathons"]
            except (requests.RequestException, ValueError, KeyError):
                return Response({"hackathons": [], "unavailable": True})
            cache.set(key, items, 600)
        return Response({"hackathons": items})


class JobsView(APIView):
    throttle_scope = "library"

    def get(self, request):
        q = request.query_params.get("q", "").strip()
        country = request.query_params.get("country", "in").lower()[:2]
        if len(q) > 80:
            return Response({"message": "Search is too long."}, status=status.HTTP_400_BAD_REQUEST)
        names = [n for n, (_, ok) in jobs.BOARDS.items() if ok()]
        out, errors, stale, misses, old = {}, [], [], [], {}
        for n in names:
            key = f"j:{n}:{_h(q.lower(), country)}"
            hit = docstore.get_by_key(None, "library_cache", key)
            if hit and _fresh(hit):
                out[n] = hit["data"]["items"]
            else:
                misses.append((n, key))
                if hit: old[n] = hit["data"]["items"]

        def run(arg):
            try:
                return arg[0], jobs.BOARDS[arg[0]][0](q, country), None
            except Exception:  # noqa: BLE001
                return arg[0], None, True

        if misses:
            with ThreadPoolExecutor(max_workers=len(misses)) as pool:
                for (n, key), (_, items, err) in zip(misses, pool.map(run, misses)):
                    if not err:
                        out[n] = items; _store(key, {"items": items}, 3600)
                    elif n in old:
                        out[n] = old[n]; stale.append(n)
                    else:
                        errors.append({"source": n, "message": _why(n)})
        merged = sorted([j for l in out.values() for j in l], key=lambda j: j["posted"], reverse=True)
        return Response({"results": merged[:30], "errors": errors, "stale_sources": stale, "boards": names})


class LiveCardsView(APIView):
    """Live cards for jobs, internships, courses and skills-in-demand, matched to the student's own skills.
    The source lists are cached for everyone; the matching is done for each student on every request."""
    throttle_scope = "library"

    def get(self, request):
        p = request.query_params
        kind = p.get("kind", "jobs")
        if kind not in live.PLAN:
            return Response({"message": "Unknown kind."}, status=status.HTTP_400_BAD_REQUEST)
        q, country = p.get("q", "").strip(), p.get("country", "in").lower()[:2]
        skills = [x.strip()[:30] for x in p.get("skills", "").split(",") if x.strip()][:12]
        if len(q) > 80:
            return Response({"message": "Search is too long."}, status=status.HTTP_400_BAD_REQUEST)
        plan = [(n, fn, secs) for n, fn, ok, secs in live.PLAN[kind] if ok()]
        raw, errors, stale, misses, old = {}, [], [], [], {}
        for n, fn, secs in plan:
            key = f"l:{n}:{_h(q.lower(), country, 'intern' if n == 'themuse' else '')}"
            hit = docstore.get_by_key(None, "library_cache", key)
            if hit and _fresh(hit):
                raw[n] = hit["data"]["items"]
            else:
                misses.append((n, fn, secs, key))
                if hit:
                    old[n] = hit["data"]["items"]

        def run(arg):
            try:
                return arg[0], arg[1](q, country), None
            except Exception:  # noqa: BLE001 - one source being down must not break the rest
                return arg[0], None, True

        if misses:
            with ThreadPoolExecutor(max_workers=len(misses)) as pool:
                for (n, _, secs, key), (_, items, err) in zip(misses, pool.map(run, misses)):
                    if not err:
                        raw[n] = items; _store(key, {"items": items}, secs)
                    elif n in old:
                        raw[n] = old[n]; stale.append(n)
                    else:
                        errors.append({"source": n, "message": _why(n)})
        cards = [c for items in raw.values() for c in items]
        results = live.skills_in_demand(cards, skills, q) if kind == "skills" else live.finish(kind, cards, q, skills)
        return Response({"results": results[:40], "kind": kind, "errors": errors, "stale_sources": stale, "sources": sorted(raw), "checked_at": timezone.now().isoformat(), "personalised": bool(skills)})


class TrackerView(APIView):
    """The student's saved jobs, internships and courses with their application stage, kept on the server so every device shows the same list."""
    throttle_scope = "library"

    def get(self, request):
        row = docstore.get_by_key(request.user.id, "live_tracker", "tracker")
        return Response({"saved": (row or {}).get("data", {}).get("saved", {})})

    def put(self, request):
        saved = live.clean_tracker(request.data.get("saved"), int(timezone.now().timestamp() * 1000))
        row = docstore.get_by_key(request.user.id, "live_tracker", "tracker")
        if not (row and docstore.update(request.user.id, "live_tracker", row["id"], {"saved": saved})):
            docstore.put(request.user.id, "live_tracker", {"saved": saved}, key="tracker")
        return Response({"saved": saved})
