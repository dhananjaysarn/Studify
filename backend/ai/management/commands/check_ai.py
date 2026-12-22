import sys

from django.core.management.base import BaseCommand

from ai.services import check_each_provider, describe_providers


class Command(BaseCommand):
    help = "Tests every AI provider with a tiny real request and says exactly what to fix. Usage: python manage.py check_ai"

    def handle(self, *args, **options):
        self.stdout.write("AI providers (tried in this order):")
        for row in describe_providers():
            state = "configured" if row["configured"] else "not configured"
            used = "" if row["active"] else "  (not in the current chain)"
            self.stdout.write(f"  {row['name']:<7} {state:<15} models: {', '.join(row['models']) or '-'}{used}")
        ready = [r for r in describe_providers() if r["active"] and r["configured"] and r["name"] != "free"]
        self.stdout.write(self.style.SUCCESS(f"\nVerify mode (several AIs answer, one final answer): ON with {len(ready)} keyed providers") if len(ready) >= 2
                          else self.style.WARNING("\nVerify mode: OFF. It needs 2 or more keyed providers. Add a free Groq or Cerebras key next to Gemini; until then answers use normal failover."))
        self.stdout.write("\nLive test (one tiny request each):")
        results = check_each_provider()
        if not results:
            self.stderr.write("  No provider is active. Check AI_PROVIDER.")
            sys.exit(1)
        for r in results:
            if r["ok"]:
                self.stdout.write(self.style.SUCCESS(f"  OK    {r['name']:<7} {r['seconds']}s  model={r['model'] or '-'}  reply={r['reply']!r}"))
            else:
                self.stdout.write(self.style.ERROR(f"  FAIL  {r['name']:<7} {r['seconds']}s  {r['error']}"))
                if r["hint"]:
                    self.stdout.write(f"        fix: {r['hint']}")
        if not any(r["ok"] for r in results):
            self.stderr.write("\nNo AI provider is working. AI features will show 'temporarily unavailable'.")
            sys.exit(1)
        self.stdout.write(self.style.SUCCESS("\nAI is working."))
