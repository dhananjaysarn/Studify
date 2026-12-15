"""Free, key-less open sources for study material. Each source: search(q, n) -> normalised items, content(ref) -> readable text.
Base URLs come from settings so they can be mirrored or faked in tests. Nothing here takes a URL from the user:
only validated ids are ever appended to a fixed base (no SSRF)."""
import re
from urllib.parse import quote

from django.conf import settings

from . import net

UA = "Studify/1.0 (student study platform; mailto:{})"
WIKI_LICENSE = ("CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/")


def _get(url, params=None, name="web", **kw):
    return net.fetch(name, url, params=params, **kw)


def _https(u):
    return u if isinstance(u, str) and u.lower().startswith("https://") else ""


def _item(source, kind, ref, title, **kw):
    return {"id": f"{source}:{ref}", "source": source, "kind": kind, "title": (title or "Untitled")[:200], "authors": kw.get("authors", ""),
            "year": kw.get("year"), "snippet": (kw.get("snippet") or "")[:400], "url": _https(kw.get("url", "")), "pdf_url": _https(kw.get("pdf_url", "")),
            "readable": kw.get("readable", False), "license": kw.get("license", ""), "license_url": kw.get("license_url", "")}


def _pages(d):
    p = (d.get("query") or {}).get("pages") or []
    return list(p.values()) if isinstance(p, dict) else p


def _mediawiki(source, base_key, kind, label):
    def search(q, n):
        d = _get(settings.LIBRARY_URLS[base_key] + "/w/api.php", name=source, params={"action": "query", "generator": "search", "gsrsearch": q, "gsrlimit": n, "gsrnamespace": 0,
                 "prop": "extracts|info", "exintro": 1, "explaintext": 1, "exlimit": "max", "inprop": "url", "format": "json", "formatversion": 2})
        pages = sorted(_pages(d), key=lambda p: p.get("index", 0))
        return [_item(source, kind, p["pageid"], p.get("title"), snippet=p.get("extract"), url=p.get("fullurl"), readable=True,
                      license=WIKI_LICENSE[0], license_url=WIKI_LICENSE[1], authors=label) for p in pages if p.get("pageid")]

    def content(ref):
        d = _get(settings.LIBRARY_URLS[base_key] + "/w/api.php", name=source, params={"action": "query", "pageids": ref, "prop": "extracts|info", "explaintext": 1, "inprop": "url", "format": "json", "formatversion": 2})
        p = (_pages(d) or [{}])[0]
        return {"title": p.get("title", ""), "text": (p.get("extract") or "")[:40000], "url": _https(p.get("fullurl", "")), "license": WIKI_LICENSE[0], "license_url": WIKI_LICENSE[1], "links": []}
    return {"kind": kind, "ref": r"\d{1,12}", "search": search, "content": content}


def _abstract(inv):
    if not isinstance(inv, dict):
        return ""
    words = [(pos, w) for w, positions in inv.items() for pos in positions]
    return " ".join(w for _, w in sorted(words))


def _openalex_search(q, n):
    params = {"search": q, "filter": "open_access.is_oa:true", "per-page": n}
    if settings.LIBRARY_MAILTO:
        params["mailto"] = settings.LIBRARY_MAILTO
    out = []
    for w in _get(settings.LIBRARY_URLS["openalex"] + "/works", params, name="openalex").get("results", []):
        ref = str(w.get("id", "")).rsplit("/", 1)[-1]
        if not re.fullmatch(r"W\d+", ref):
            continue
        loc = w.get("best_oa_location") or {}
        out.append(_item("openalex", "paper", ref, w.get("title"), authors=", ".join(a.get("author", {}).get("display_name", "") for a in (w.get("authorships") or [])[:3]),
                         year=w.get("publication_year"), snippet=_abstract(w.get("abstract_inverted_index")), url=w.get("doi") or w.get("id"),
                         pdf_url=loc.get("pdf_url"), readable=True, license="Open access (check the paper's licence)"))
    return out


def _openalex_content(ref):
    w = _get(f"{settings.LIBRARY_URLS['openalex']}/works/{ref}", name="openalex")
    loc = w.get("best_oa_location") or {}
    return {"title": w.get("title", ""), "text": _abstract(w.get("abstract_inverted_index"))[:20000] or "No abstract is available. Open the paper for the full text.", "url": _https(w.get("doi") or w.get("id", "")),
            "license": "Open access (check the paper's licence)", "license_url": "", "links": [{"label": "Download PDF", "url": _https(loc.get("pdf_url", ""))}] if loc.get("pdf_url") else []}


def _doaj_search(q, n):
    d = _get(f"{settings.LIBRARY_URLS['doaj']}/api/search/articles/{quote(q, safe='')}", {"pageSize": n}, name="doaj")
    out = []
    for r in d.get("results", []):
        b, ref = r.get("bibjson") or {}, r.get("id", "")
        if not re.fullmatch(r"[0-9a-f]{32}", ref):
            continue
        link = next((l.get("url") for l in b.get("link", []) if l.get("type") == "fulltext"), "") or next((l.get("url") for l in b.get("link", [])), "")
        out.append(_item("doaj", "paper", ref, b.get("title"), authors=", ".join(a.get("name", "") for a in (b.get("author") or [])[:3]), year=b.get("year"),
                         snippet=b.get("abstract"), url=link, readable=True, license="Open-access journal (DOAJ)"))
    return out


def _doaj_content(ref):
    b = (_get(f"{settings.LIBRARY_URLS['doaj']}/api/articles/{ref}", name="doaj").get("bibjson")) or {}
    link = next((l.get("url") for l in b.get("link", []) if l.get("type") == "fulltext"), "")
    return {"title": b.get("title", ""), "text": (b.get("abstract") or "No abstract available.")[:20000], "url": _https(link), "license": "Open-access journal (DOAJ)", "license_url": "", "links": []}


def _gutenberg_search(q, n):
    out = []
    for b in _get(settings.LIBRARY_URLS["gutendex"] + "/books/", {"search": q}, name="gutenberg").get("results", [])[:n]:
        f = b.get("formats") or {}
        html = f.get("text/html") or f.get("text/html; charset=utf-8") or ""
        epub = f.get("application/epub+zip", "")
        out.append(_item("gutenberg", "textbook", b["id"], b.get("title"), authors=", ".join(a.get("name", "") for a in (b.get("authors") or [])[:2]),
                         snippet="Subjects: " + "; ".join((b.get("subjects") or [])[:4]), url=html or f"https://www.gutenberg.org/ebooks/{b['id']}", pdf_url=epub,
                         license="Public domain (US), Project Gutenberg"))
    return out


def _openlibrary_search(q, n):
    out = []
    for d in _get(settings.LIBRARY_URLS["openlibrary"] + "/search.json", {"q": q, "has_fulltext": "true", "limit": n, "fields": "key,title,author_name,first_publish_year,ia"}, name="openlibrary").get("docs", []):
        key = str(d.get("key", ""))
        ia = (d.get("ia") or [""])[0]
        if not re.fullmatch(r"/works/OL\d+W", key):
            continue
        out.append(_item("openlibrary", "textbook", key.rsplit("/", 1)[-1], d.get("title"), authors=", ".join((d.get("author_name") or [])[:2]), year=d.get("first_publish_year"),
                         snippet="Free to read or borrow on the Internet Archive.", url=f"https://openlibrary.org{key}", pdf_url=f"https://archive.org/download/{ia}/{ia}.pdf" if re.fullmatch(r"[\w.\-]+", ia or "") else "",
                         license="Free to borrow (Internet Archive)"))
    return out



# ---------------------------------------------------------------- arXiv (CS / maths / physics preprints; Atom XML)
ATOM = "{http://www.w3.org/2005/Atom}"
ARXIV_ID = r"(?:\d{4}\.\d{4,5}|[a-z\-]+(?:\.[A-Z]{2})?/\d{7})"


def _arxiv_parse(xml_text):
    from defusedxml import ElementTree as ET  # safe against entity-expansion attacks
    out = []
    for e in ET.fromstring(xml_text).findall(f"{ATOM}entry"):
        raw = (e.findtext(f"{ATOM}id") or "").rsplit("/abs/", 1)[-1]
        ref = re.sub(r"v\d+$", "", raw)
        if not re.fullmatch(ARXIV_ID, ref):
            continue
        links = {l.get("title") or l.get("rel"): l.get("href", "") for l in e.findall(f"{ATOM}link")}
        year = (e.findtext(f"{ATOM}published") or "")[:4]
        out.append({"ref": ref, "title": " ".join((e.findtext(f"{ATOM}title") or "").split()), "summary": " ".join((e.findtext(f"{ATOM}summary") or "").split()),
                    "authors": ", ".join((a.findtext(f"{ATOM}name") or "") for a in e.findall(f"{ATOM}author")[:3]), "year": int(year) if year.isdigit() else None,
                    "pdf": links.get("pdf", "").replace("http://", "https://", 1), "abs": f"https://arxiv.org/abs/{ref}"})
    return out


def _arxiv_search(q, n):
    terms = " AND ".join(f"all:{w}" for w in re.findall(r"[\w\-]+", q)[:6]) or f"all:{q}"
    xml = _get(settings.LIBRARY_URLS["arxiv"] + "/api/query", {"search_query": terms, "start": 0, "max_results": n, "sortBy": "relevance"}, name="arxiv", as_text=True)
    return [_item("arxiv", "paper", r["ref"], r["title"], authors=r["authors"], year=r["year"], snippet=r["summary"], url=r["abs"], pdf_url=r["pdf"], readable=True,
                  license="arXiv preprint (check the paper's licence)") for r in _arxiv_parse(xml)]


def _arxiv_content(ref):
    xml = _get(settings.LIBRARY_URLS["arxiv"] + "/api/query", {"id_list": ref}, name="arxiv", as_text=True)
    r = (_arxiv_parse(xml) or [None])[0]
    if not r:
        raise net.SourceDown("not found")
    return {"title": r["title"], "text": f"{r['authors']} ({r['year']})\n\n{r['summary']}", "url": r["abs"], "license": "arXiv preprint (check the paper's licence)", "license_url": "",
            "links": [{"label": "Download PDF", "url": r["pdf"]}] if r["pdf"] else []}


# ---------------------------------------------------------------- Stack Exchange (doubts answered by the community)
SE_SITES = {"stackoverflow", "math", "physics", "chemistry", "electronics", "softwareengineering", "unix", "askubuntu", "superuser", "datascience", "stats", "english"}


def pick_site(subject_and_query: str, requested: str = "") -> str:
    if requested in SE_SITES:
        return requested
    t = subject_and_query.lower()
    for site, words in (("math", ("math", "calculus", "algebra", "probability", "integral", "matrix")), ("physics", ("physics", "quantum", "optics", "mechanics")),
                        ("chemistry", ("chemistry", "organic", "reaction")), ("electronics", ("circuit", "electronics", "transistor", "arduino", "esp32", "microcontroller")),
                        ("stats", ("statistics", "regression")), ("datascience", ("machine learning", "neural", "data science")), ("unix", ("linux", "shell", "bash"))):
        if any(w in t for w in words):
            return site
    return "stackoverflow"


class _Text(__import__("html.parser", fromlist=["HTMLParser"]).HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.out, self.pre = [], False

    def handle_starttag(self, tag, attrs):
        if tag == "pre": self.pre = True; self.out.append("\n```\n")
        elif tag in ("p", "br", "li", "h1", "h2", "h3"): self.out.append("\n")

    def handle_endtag(self, tag):
        if tag == "pre": self.pre = False; self.out.append("\n```\n")

    def handle_data(self, d): self.out.append(d)


def html_to_text(html, limit=12000):
    p = _Text(); p.feed(html or "")
    return re.sub(r"\n{3,}", "\n\n", "".join(p.out)).strip()[:limit]


def _se_params(site, extra):
    p = {"site": site, **extra}
    if settings.STACKEXCHANGE_KEY:
        p["key"] = settings.STACKEXCHANGE_KEY
    return p


def _se_search(q, n, site="stackoverflow"):
    d = _get(settings.LIBRARY_URLS["stackexchange"] + "/2.3/search/advanced", _se_params(site, {"order": "desc", "sort": "relevance", "q": q, "pagesize": n, "accepted": "True", "filter": "withbody"}), name="stackexchange")
    out = []
    for it in d.get("items", []):
        qid = it.get("question_id")
        if not isinstance(qid, int):
            continue
        out.append(_item("stackexchange", "qa", f"{site}.{qid}", html_to_text(it.get("title", ""), 200), authors=(it.get("owner") or {}).get("display_name", ""),
                         snippet=f"{it.get('answer_count', 0)} answers · score {it.get('score', 0)} · " + html_to_text(it.get("body", ""), 300), url=it.get("link"), readable=True,
                         license="CC BY-SA (Stack Exchange)", license_url="https://stackoverflow.com/help/licensing"))
    return out


def _se_content(ref):
    site, qid = ref.split(".")
    if site not in SE_SITES:
        raise net.SourceDown("bad site")
    qd = _get(f"{settings.LIBRARY_URLS['stackexchange']}/2.3/questions/{qid}", _se_params(site, {"filter": "withbody"}), name="stackexchange").get("items", [{}])[0]
    ans = _get(f"{settings.LIBRARY_URLS['stackexchange']}/2.3/questions/{qid}/answers", _se_params(site, {"order": "desc", "sort": "votes", "filter": "withbody", "pagesize": 3}), name="stackexchange").get("items", [])
    parts = [f"QUESTION: {html_to_text(qd.get('title', ''), 300)}\n{html_to_text(qd.get('body', ''), 4000)}"]
    for a in ans:
        parts.append(f"{'ACCEPTED ANSWER' if a.get('is_accepted') else 'ANSWER'} (score {a.get('score', 0)}, by {(a.get('owner') or {}).get('display_name', 'unknown')}):\n{html_to_text(a.get('body', ''), 5000)}")
    return {"title": html_to_text(qd.get("title", ""), 200), "text": "\n\n".join(parts)[:30000], "url": _https(qd.get("link", "")), "license": "CC BY-SA (Stack Exchange). Attribution: authors named above, link to the question.",
            "license_url": "https://stackoverflow.com/help/licensing", "links": []}


# ---------------------------------------------------------------- Dictionary (single words only)
def _dict_search(q, n):
    word = q.strip().lower()
    if not re.fullmatch(r"[a-z][a-z\-']{1,39}", word):
        return []
    d = _get(f"{settings.LIBRARY_URLS['dictionary']}/api/v2/entries/en/{quote(word, safe='')}", name="dictionary", empty_on=(404,))
    if not d or not isinstance(d, list):
        return []
    first = ((d[0].get("meanings") or [{}])[0].get("definitions") or [{}])[0].get("definition", "")
    return [_item("dictionary", "define", word, d[0].get("word", word), snippet=first, url=f"https://en.wiktionary.org/wiki/{quote(word)}", readable=True, license="Wiktionary (CC BY-SA)", license_url="https://creativecommons.org/licenses/by-sa/4.0/")]


def _dict_content(ref):
    d = _get(f"{settings.LIBRARY_URLS['dictionary']}/api/v2/entries/en/{quote(ref, safe='')}", name="dictionary", empty_on=(404,))
    if not d:
        raise net.SourceDown("no definition")
    lines = []
    for m in (d[0].get("meanings") or [])[:4]:
        lines.append(f"({m.get('partOfSpeech', '')})")
        for df in (m.get("definitions") or [])[:3]:
            lines.append(f"  • {df.get('definition', '')}" + (f"  e.g. {df['example']}" if df.get("example") else ""))
    return {"title": d[0].get("word", ref), "text": (f"/{d[0].get('phonetic')}/\n" if d[0].get("phonetic") else "") + "\n".join(lines), "url": f"https://en.wiktionary.org/wiki/{quote(ref)}",
            "license": "Wiktionary (CC BY-SA)", "license_url": "https://creativecommons.org/licenses/by-sa/4.0/", "links": []}


# ---------------------------------------------------------------- GitHub "good first issues" (open-source starting points)
LANGS = {"python": "python", "javascript": "javascript", "typescript": "typescript", "java": "java", "c++": "c++", "rust": "rust", "go": "go", "golang": "go", "kotlin": "kotlin", "php": "php", "ruby": "ruby", "swift": "swift", "c#": "c#", "react": "javascript", "django": "python", "flask": "python"}


def _github_search(q, n):
    words = re.findall(r"[\w+#.\-]+", q.lower())
    lang = next((LANGS[w] for w in words if w in LANGS), "")
    topic = " ".join(w for w in words if w not in LANGS)[:60]
    query = f'label:"good first issue" state:open is:issue ' + (f"language:{lang} " if lang else "") + topic
    h = {"Accept": "application/vnd.github+json"}
    if settings.GITHUB_TOKEN:
        h["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"
    d = _get(settings.LIBRARY_URLS["github"] + "/search/issues", {"q": query.strip(), "sort": "updated", "order": "desc", "per_page": n}, name="github", headers=h)
    out = []
    for it in d.get("items", []):
        m = re.search(r"/repos/([\w.\-]+/[\w.\-]+)$", it.get("repository_url", ""))
        if not m or not isinstance(it.get("id"), int):
            continue
        labels = ", ".join(l.get("name", "") for l in it.get("labels", [])[:4])
        out.append(_item("github", "opensource", it["id"], it.get("title"), authors=m.group(1), snippet=f"{labels} · {it.get('comments', 0)} comments · " + (it.get("body") or "")[:200].replace("\n", " "),
                         url=it.get("html_url"), license="Open-source project issue (see the repository's licence)"))
    return out


# ---------------------------------------------------------------- YouTube lectures (needs a FREE key)
def _youtube_search(q, n):
    d = _get(settings.LIBRARY_URLS["youtube"] + "/youtube/v3/search", {"part": "snippet", "type": "video", "videoEmbeddable": "true", "videoSyndicated": "true", "safeSearch": "strict",
             "maxResults": n, "q": f"{q} lecture tutorial", "key": settings.YOUTUBE_API_KEY}, name="youtube")
    out = []
    for it in d.get("items", []):
        vid, sn = (it.get("id") or {}).get("videoId", ""), it.get("snippet") or {}
        if not re.fullmatch(r"[\w\-]{11}", vid):
            continue
        out.append(_item("youtube", "video", vid, sn.get("title"), authors=sn.get("channelTitle", ""), year=int(sn["publishedAt"][:4]) if sn.get("publishedAt", "")[:4].isdigit() else None,
                         snippet=sn.get("description", ""), url=f"https://www.youtube.com/watch?v={vid}", readable=True, license="Video by its creator (YouTube terms)"))
    return out


def _youtube_content(ref):
    return {"title": "", "text": "", "embed_url": f"https://www.youtube-nocookie.com/embed/{ref}", "url": f"https://www.youtube.com/watch?v={ref}", "license": "Video by its creator (YouTube terms)", "license_url": "", "links": []}


# ---------------------------------------------------------------- registry
SOURCES = {
    "wikipedia": _mediawiki("wikipedia", "wikipedia", "notes", "Wikipedia"),
    "wikiversity": _mediawiki("wikiversity", "wikiversity", "notes", "Wikiversity"),
    "wikibooks": _mediawiki("wikibooks", "wikibooks", "textbook", "Wikibooks"),
    "openalex": {"kind": "paper", "ref": r"W\d+", "search": _openalex_search, "content": _openalex_content},
    "doaj": {"kind": "paper", "ref": r"[0-9a-f]{32}", "search": _doaj_search, "content": _doaj_content},
    "arxiv": {"kind": "paper", "ref": ARXIV_ID, "search": _arxiv_search, "content": _arxiv_content},
    "gutenberg": {"kind": "textbook", "ref": r"\d{1,9}", "search": _gutenberg_search, "content": None},
    "openlibrary": {"kind": "textbook", "ref": r"OL\d+W", "search": _openlibrary_search, "content": None},
    "stackexchange": {"kind": "qa", "ref": r"[a-z]{3,20}\.\d{1,10}", "search": _se_search, "content": _se_content},
    "dictionary": {"kind": "define", "ref": r"[a-z][a-z\-']{1,39}", "search": _dict_search, "content": _dict_content},
    "github": {"kind": "opensource", "ref": r"\d{1,15}", "search": _github_search, "content": None},
    "youtube": {"kind": "video", "ref": r"[\w\-]{11}", "search": _youtube_search, "content": _youtube_content, "key": "YOUTUBE_API_KEY"},
}
# Sources that need a free key stay OFF until it is set (a missing key is not an error).
META = {
    "wikipedia": ("Wikipedia", None, ""), "wikiversity": ("Wikiversity", None, ""), "wikibooks": ("Wikibooks", None, ""), "openalex": ("OpenAlex", None, ""), "doaj": ("DOAJ journals", None, ""),
    "arxiv": ("arXiv preprints", None, ""), "gutenberg": ("Project Gutenberg", None, ""), "openlibrary": ("Open Library", None, ""), "stackexchange": ("Stack Exchange Q&A", None, ""),
    "dictionary": ("Dictionary", None, ""), "github": ("GitHub good-first-issues", None, ""),
    "youtube": ("YouTube lectures", "YOUTUBE_API_KEY", "https://console.cloud.google.com/apis/library/youtube.googleapis.com"),
}
OPTIONAL_KEYS = {"STACKEXCHANGE_KEY": ("Stack Exchange: higher daily quota (300 to 10,000 requests)", "https://stackapps.com/apps/oauth/register"), "GITHUB_TOKEN": ("GitHub: higher hourly limit (60 to 5,000)", "https://github.com/settings/tokens"),
                 "LIBRARY_MAILTO": ("OpenAlex/Wikimedia: faster polite pool (just your email, no signup)", ""), "ADZUNA_APP_ID": ("Adzuna jobs incl. India (also needs ADZUNA_APP_KEY)", "https://developer.adzuna.com/signup")}


def enabled(name: str) -> bool:
    k = SOURCES[name].get("key")
    return not k or bool(getattr(settings, k, ""))


TYPES = {
    "all": ["wikipedia", "wikiversity", "wikibooks", "openalex", "doaj", "arxiv", "gutenberg", "openlibrary", "stackexchange", "youtube"],
    "textbook": ["wikibooks", "gutenberg", "openlibrary"], "paper": ["openalex", "doaj", "arxiv"], "notes": ["wikipedia", "wikiversity"],
    "video": ["youtube"], "qa": ["stackexchange"], "define": ["dictionary"], "opensource": ["github"],
}
