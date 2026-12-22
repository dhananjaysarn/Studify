import time

from django.core.management.base import BaseCommand

from library import live, net


class Command(BaseCommand):
    help = "LIVE self-test of the job, internship and course sources behind the live cards. Run once where there is internet: python manage.py check_live"

    def handle(self, *a, **o):
        net.reset_breakers()
        rows, seen = [], set()
        for kind, plan in live.PLAN.items():
            for name, fn, enabled, _ in plan:
                if name in seen or kind == "skills":
                    continue
                seen.add(name)
                if not enabled():
                    rows.append(("SKIPPED", name, 0, "needs its free key (see backend/.env.example)")); continue
                t0 = time.time()
                try:
                    cards = fn("python" if name != "coursera" else "python", "in")
                    bad = [c for c in cards if not c["title"] or not c["url"]]
                    status, detail = ("FAIL", "0 cards: the API answered but nothing could be read") if not cards else ("FAIL", f"{len(bad)} cards without title or https link") if bad else ("PASS", f"{len(cards)} cards, e.g. '{cards[0]['title'][:45]}' ({cards[0]['posted'] or 'no date'})")
                except Exception as exc:  # noqa: BLE001
                    status, detail = "FAIL", f"{type(exc).__name__}: {exc}"
                rows.append((status, name, int((time.time() - t0) * 1000), detail))
        for status, name, ms, detail in rows:
            self.stdout.write(f"{status:8} {name:10} {ms:>5} ms  {detail}")
        failed = [r for r in rows if r[0] == "FAIL"]
        self.stdout.write((self.style.ERROR if failed else self.style.SUCCESS)(f"\n{sum(r[0] == 'PASS' for r in rows)} passed, {len(failed)} failed"))
        if failed:
            raise SystemExit(1)
