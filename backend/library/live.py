"""Live cards for jobs, internships, courses and skills-in-demand.
Every card is normalised to one shape, carries its real posting date (so students see how fresh it is) and is matched
against the student's own skills. Sources are cached once for everyone; matching is done per request, so it is always personal.
Skills-in-demand is COUNTED from the live postings that were just fetched, never invented."""
import re
from datetime import datetime, timezone

from django.conf import settings

from . import net, sources

MAX_AGE_DAYS = 60  # an opening older than this is probably filled
INTERN = re.compile(r"\b(intern|internship|trainee|apprentice|fresher|graduate|entry[- ]level|junior)\b", re.I)
VOCAB = ["python", "javascript", "typescript", "react", "node", "django", "flask", "java", "c++", "c#", "go", "rust", "php", "html", "css", "tailwind", "sql", "postgresql", "mongodb",
         "aws", "azure", "docker", "kubernetes", "git", "linux", "rest api", "graphql", "machine learning", "data analysis", "pandas", "excel", "power bi", "figma", "testing", "devops", "android", "flutter", "swift"]


def _text(html, n=220):
    return re.sub(r"\s+", " ", sources.html_to_text(html or "", 4000)).strip()[:n]


def _date(v):
    """Any API date (ISO string or unix seconds) -> 'YYYY-MM-DD' or ''."""
    try:
        if isinstance(v, (int, float)):
            return datetime.fromtimestamp(v, timezone.utc).date().isoformat()
        return datetime.fromisoformat(str(v).replace("Z", "+00:00")).date().isoformat() if v else ""
    except (ValueError, OSError):
        return ""


def _card(kind, source, ref, title, org="", location="", url="", posted="", summary="", tags=None, stat="", badge=""):
    return {"id": f"{source}:{ref}", "kind": kind, "source": source, "title": (title or "Untitled")[:160], "org": (org or "")[:100], "location": (location or "")[:100],
            "url": url if isinstance(url, str) and url.lower().startswith("https://") else "", "posted": _date(posted), "summary": summary, "tags": [t for t in (tags or []) if t][:5], "stat": stat, "badge": badge}


# ---------------------------------------------------------------- sources (each returns cards; raises net.SourceDown when down)
def remotive(q, country):
    d = net.fetch("remotive", settings.LIBRARY_URLS["remotive"] + "/api/remote-jobs", {"search": q, "limit": 30})
    return [_card("job", "Remotive", j["id"], j.get("title"), j.get("company_name"), j.get("candidate_required_location") or "Remote", j.get("url"), j.get("publication_date"), _text(j.get("description")),
                  [j.get("category")] + (j.get("tags") or []), j.get("salary") or "", str(j.get("job_type") or "").replace("_", " ")) for j in d.get("jobs", []) if j.get("id")]


def arbeitnow(q, country):
    d = net.fetch("arbeitnow", settings.LIBRARY_URLS["arbeitnow"] + "/api/job-board-api")
    words = [w for w in re.findall(r"\w+", q.lower()) if len(w) > 1]
    out = []
    for j in d.get("data", []):
        hay = f"{j.get('title', '')} {' '.join(j.get('tags') or [])} {j.get('description', '')}".lower()
        if words and not any(w in hay for w in words):
            continue
        if j.get("slug"):
            out.append(_card("job", "Arbeitnow", j["slug"], j.get("title"), j.get("company_name"), j.get("location") or ("Remote" if j.get("remote") else ""), j.get("url"), j.get("created_at"), _text(j.get("description")), j.get("tags"), "", "remote" if j.get("remote") else ""))
    return out[:30]


def themuse(q, country):
    d = net.fetch("themuse", settings.LIBRARY_URLS["themuse"] + "/api/public/jobs", {"page": 1, "level": "Internship"})
    return [_card("job", "The Muse", j["id"], j.get("name"), (j.get("company") or {}).get("name"), ", ".join(x.get("name", "") for x in j.get("locations", [])[:2]), (j.get("refs") or {}).get("landing_page"), j.get("publication_date"),
                  _text(j.get("contents")), [c.get("name") for c in j.get("categories", [])], "", "internship") for j in d.get("results", []) if j.get("id")]


def adzuna(q, country):
    c = country if re.fullmatch(r"[a-z]{2}", country) else "in"
    d = net.fetch("adzuna", f"{settings.LIBRARY_URLS['adzuna']}/v1/api/jobs/{c}/search/1", {"app_id": settings.ADZUNA_APP_ID, "app_key": settings.ADZUNA_APP_KEY, "results_per_page": 30, "what": q, "content-type": "application/json"})
    return [_card("job", "Adzuna", j["id"], j.get("title"), (j.get("company") or {}).get("display_name"), (j.get("location") or {}).get("display_name"), j.get("redirect_url"), j.get("created"), _text(j.get("description")),
                  [(j.get("category") or {}).get("label")], "") for j in d.get("results", []) if j.get("id")]


def coursera(q, country):
    d = net.fetch("coursera", settings.LIBRARY_URLS["coursera"] + "/api/courses.v1", {"q": "search", "query": q or "programming", "limit": 12, "fields": "name,slug,description,workload,primaryLanguages"})
    return [_card("course", "Coursera", c["slug"], c.get("name"), "Coursera", "Online", f"https://www.coursera.org/learn/{c['slug']}", "", _text(c.get("description")), (c.get("primaryLanguages") or [])[:1], c.get("workload") or "", "course")
            for c in d.get("elements", []) if re.fullmatch(r"[\w\-]{2,120}", c.get("slug") or "")]


def youtube(q, country):
    return [_card("course", "YouTube", i["id"].split(":", 1)[1], i["title"], i["authors"], "Online", i["url"], f"{i['year']}-01-01" if i.get("year") else "", i["snippet"][:220], [], "", "video lecture")
            for i in sources.SOURCES["youtube"]["search"](f"{q} full course", 8)]


# kind -> [(name, function, enabled?, cache seconds)]
PLAN = {
    "jobs": [("remotive", remotive, lambda: True, 3600), ("arbeitnow", arbeitnow, lambda: True, 3600), ("adzuna", adzuna, lambda: bool(settings.ADZUNA_APP_ID and settings.ADZUNA_APP_KEY), 3600)],
    "internships": [("themuse", themuse, lambda: True, 3600), ("remotive", remotive, lambda: True, 3600), ("arbeitnow", arbeitnow, lambda: True, 3600), ("adzuna", adzuna, lambda: bool(settings.ADZUNA_APP_ID and settings.ADZUNA_APP_KEY), 3600)],
    "courses": [("coursera", coursera, lambda: True, 21600), ("youtube", youtube, lambda: bool(settings.YOUTUBE_API_KEY), 21600)],
}
PLAN["skills"] = PLAN["jobs"]


# ---------------------------------------------------------------- shaping
def _has(hay, word):
    return re.search(rf"(?<![\w+#]){re.escape(word.lower())}(?![\w+#])", hay) is not None


def finish(kind, cards, q, skills, now=None):
    """Drop expired / duplicate cards, add freshness and the student's skill match, then rank. Pure function: easy to test."""
    today = (now or datetime.now(timezone.utc)).date()
    seen, out = set(), []
    for c in cards:
        key = (c["title"].lower().strip(), c["org"].lower().strip())
        if key in seen:
            continue
        seen.add(key)
        age = (today - datetime.fromisoformat(c["posted"]).date()).days if c["posted"] else None
        hay = f"{c['title']} {c['org']} {c['summary']} {' '.join(c['tags'])}".lower()
        if kind == "internships" and not (INTERN.search(c["title"]) or c["badge"] == "internship" or INTERN.search(" ".join(c["tags"]))):
            continue
        if kind in ("jobs", "internships") and age is not None and age > MAX_AGE_DAYS:
            continue
        matched = [s for s in skills if _has(hay, s)]
        out.append({**c, "age_days": age, "fresh": "" if age is None else "new" if age <= 2 else "recent" if age <= 14 else "older",
                    "matched": matched, "match": min(100, round(100 * len(matched) / max(1, min(len(skills), 4)))) if skills else None})
    out.sort(key=lambda c: (-(c["match"] or 0), c["age_days"] if c["age_days"] is not None else 9999))
    return out


def skills_in_demand(cards, skills, q):
    """Counts how many of the live postings mention each skill, then marks which ones the student already lists."""
    have = {s.lower() for s in skills}
    total = len(cards) or 1
    counts = []
    for word in VOCAB:
        n = sum(1 for c in cards if _has(f"{c['title']} {c['summary']} {' '.join(c['tags'])}".lower(), word))
        if n:
            counts.append((word, n))
    counts.sort(key=lambda x: -x[1])
    today = datetime.now(timezone.utc).date().isoformat()
    return [{"id": f"skill:{w}", "kind": "skill", "source": "Live postings", "title": w.title() if len(w) > 3 else w.upper(), "org": "", "location": "", "posted": today, "age_days": 0, "fresh": "new",
             "url": f"https://www.coursera.org/search?query={w.replace(' ', '%20')}", "summary": f"Asked for in {n} of {total} live openings{f' for “{q}”' if q else ''}.", "tags": [], "stat": f"{round(100 * n / total)}% of openings",
             "badge": "you have this" if w in have else "skill gap", "matched": [w] if w in have else [], "match": 100 if w in have else 0} for w, n in counts[:12]]


# ---------------------------------------------------------------- the student's saved cards + application stages (kept per student, synced between devices)
STAGES = ["Saved", "Applied", "Interview", "Offer", "Rejected"]
MAX_TRACKED, TOMBSTONE_DAYS = 200, 30


def _s(v, n):
    return v.strip()[:n] if isinstance(v, str) else ""


def clean_tracker(raw, now_ms):
    """Validates what a browser sends before it is stored: only known fields, https links only, sizes capped, newest 200 kept,
    and 'removed' markers older than 30 days dropped. Never raises on bad input; bad entries are skipped."""
    out = {}
    for cid, e in (raw.items() if isinstance(raw, dict) else []):
        item = e.get("item") if isinstance(e, dict) else None
        if not (isinstance(cid, str) and re.fullmatch(r"[\w:.\-]{1,120}", cid) and isinstance(item, dict)):
            continue
        url = _s(item.get("url"), 500)
        if not url.lower().startswith("https://") or not _s(item.get("title"), 160):
            continue
        updated = e.get("updated") if isinstance(e.get("updated"), (int, float)) and 0 < e.get("updated") < 4e12 else now_ms
        removed = e.get("removed") is True
        if removed and now_ms - updated > TOMBSTONE_DAYS * 86_400_000:
            continue
        match = item.get("match")
        out[cid] = {"item": {"id": cid, "title": _s(item.get("title"), 160), "url": url, "source": _s(item.get("source"), 40), "date": _s(item.get("date"), 30), "subtitle": _s(item.get("subtitle"), 200),
                             "summary": _s(item.get("summary"), 300), "tags": [_s(t, 30) for t in (item.get("tags") or [])[:5] if isinstance(t, str)], "badge": _s(item.get("badge"), 40), "stat": _s(item.get("stat"), 60),
                             "match": match if isinstance(match, int) and 0 <= match <= 100 else None, "matched": [_s(t, 30) for t in (item.get("matched") or [])[:8] if isinstance(t, str)], "fresh": _s(item.get("fresh"), 10)},
                    "feed": _s(e.get("feed"), 30), "status": e.get("status") if e.get("status") in STAGES else "Saved", "updated": int(updated), "removed": removed}
    return dict(sorted(out.items(), key=lambda kv: -kv[1]["updated"])[:MAX_TRACKED])
