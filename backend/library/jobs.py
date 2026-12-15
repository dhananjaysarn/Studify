"""Job and internship listings from free boards, merged and cached. API keys (Adzuna) stay on the server."""
import re

from django.conf import settings

from . import net

HTTPS = lambda u: u if isinstance(u, str) and u.lower().startswith("https://") else ""  # noqa: E731


def _job(source, ref, title, company, location, url, posted, category=""):
    return {"id": f"{source}:{ref}", "source": source, "title": (title or "Untitled")[:160], "company": (company or "")[:100], "location": (location or "")[:100], "url": HTTPS(url), "posted": (posted or "")[:10], "category": category or ""}


def remotive(q, country):
    d = net.fetch("remotive", settings.LIBRARY_URLS["remotive"] + "/api/remote-jobs", {"search": q, "limit": 12})
    return [_job("remotive", j.get("id"), j.get("title"), j.get("company_name"), j.get("candidate_required_location") or "Remote", j.get("url"), j.get("publication_date"), j.get("category")) for j in d.get("jobs", []) if j.get("id")]


def arbeitnow(q, country):
    d = net.fetch("arbeitnow", settings.LIBRARY_URLS["arbeitnow"] + "/api/job-board-api")
    words = [w for w in re.findall(r"\w+", q.lower()) if len(w) > 1]
    out = []
    for j in d.get("data", []):
        hay = f"{j.get('title', '')} {' '.join(j.get('tags') or [])}".lower()
        if words and not all(w in hay for w in words):
            continue
        out.append(_job("arbeitnow", j.get("slug"), j.get("title"), j.get("company_name"), j.get("location") or ("Remote" if j.get("remote") else ""), j.get("url"), (j.get("created_at") and __import__("datetime").datetime.fromtimestamp(j["created_at"], __import__("datetime").timezone.utc).isoformat()) or "", (j.get("tags") or [""])[0]))
        if len(out) >= 12:
            break
    return [x for x in out if x["id"] != "arbeitnow:None"]


def adzuna(q, country):
    c = country if re.fullmatch(r"[a-z]{2}", country) else "in"
    d = net.fetch("adzuna", f"{settings.LIBRARY_URLS['adzuna']}/v1/api/jobs/{c}/search/1", {"app_id": settings.ADZUNA_APP_ID, "app_key": settings.ADZUNA_APP_KEY, "results_per_page": 12, "what": q, "content-type": "application/json"})
    return [_job("adzuna", j.get("id"), j.get("title"), (j.get("company") or {}).get("display_name"), (j.get("location") or {}).get("display_name"), j.get("redirect_url"), j.get("created"), (j.get("category") or {}).get("label")) for j in d.get("results", []) if j.get("id")]


BOARDS = {"remotive": (remotive, lambda: True), "arbeitnow": (arbeitnow, lambda: True), "adzuna": (adzuna, lambda: bool(settings.ADZUNA_APP_ID and settings.ADZUNA_APP_KEY))}
