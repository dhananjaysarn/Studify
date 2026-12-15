import json
import time

from django.core.management.base import BaseCommand

from library import net, sources

QUERY = {"wikipedia": "operating system", "wikiversity": "operating system", "wikibooks": "operating system", "openalex": "deadlock detection", "doaj": "operating systems",
         "arxiv": "deadlock detection", "gutenberg": "frankenstein", "openlibrary": "physics", "stackexchange": "mutex vs semaphore", "dictionary": "deadlock", "github": "python", "youtube": "operating systems"}


class Command(BaseCommand):
    help = ("LIVE self-test: calls every enabled study source with a real query, checks the response can be parsed and contains titles + links, "
            "and prints what the API actually returned if not. Run it once in the environment that has internet access.")

    def add_arguments(self, p):
        p.add_argument("--source", help="Test only this source")
        p.add_argument("--json", action="store_true")

    def handle(self, *a, **o):
        captured = {}
        real = net.fetch

        def spy(name, url, *args, **kw):  # remembers the shape of the raw reply so a mismatch can be diagnosed
            net.reset_breakers()
            try:
                data = real(name, url, *args, **kw)
            except net.SourceDown as exc:
                captured[name] = f"request failed: {exc}"
                raise
            captured[name] = f"text {len(data)} chars" if isinstance(data, str) else (f"object keys {sorted(data)[:12]}" if isinstance(data, dict) else f"{type(data).__name__} of {len(data) if hasattr(data, '__len__') else '?'}")
            return data
        net.fetch = spy
        sources.net.fetch = spy
        rows = []
        try:
            for name, src in sources.SOURCES.items():
                if o["source"] and name != o["source"]:
                    continue
                if not sources.enabled(name):
                    rows.append({"source": name, "status": "SKIPPED", "detail": f"needs free key {sources.META[name][1]}: {sources.META[name][2]}"}); continue
                t0 = time.time(); row = {"source": name}
                try:
                    items = src["search"](QUERY[name], 5)
                    bad = [i for i in items if not i["title"] or not i["url"]]
                    if not items:
                        row.update(status="FAIL", detail=f"0 results; parser found nothing in: {captured.get(name)}")
                    elif bad:
                        row.update(status="FAIL", detail=f"{len(bad)} items missing title/url; raw: {captured.get(name)}")
                    else:
                        row.update(status="PASS", detail=f"{len(items)} results, e.g. '{items[0]['title'][:50]}'")
                        readable = next((i for i in items if i["readable"] and src["content"]), None)
                        if readable:
                            c = src["content"](readable["id"].split(":", 1)[1])
                            if not (c.get("text") or c.get("embed_url")):
                                row.update(status="FAIL", detail="search works but reading content returned nothing")
                except Exception as exc:  # noqa: BLE001
                    row.update(status="FAIL", detail=f"{type(exc).__name__}: {exc}; {captured.get(name, '')}")
                row["ms"] = int((time.time() - t0) * 1000); rows.append(row)
        finally:
            net.fetch = sources.net.fetch = real
        if o["json"]:
            self.stdout.write(json.dumps(rows, indent=2))
        else:
            for r in rows:
                self.stdout.write(f"{r['status']:8} {r['source']:14} {r.get('ms', 0):>5} ms  {r['detail']}")
        failed = [r for r in rows if r["status"] == "FAIL"]
        self.stdout.write((self.style.ERROR if failed else self.style.SUCCESS)(f"\n{len([r for r in rows if r['status'] == 'PASS'])} passed, {len(failed)} failed, {len([r for r in rows if r['status'] == 'SKIPPED'])} skipped (need a key)"))
        if failed:
            raise SystemExit(1)
