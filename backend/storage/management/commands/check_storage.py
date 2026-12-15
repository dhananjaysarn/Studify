import json

from django.core.management.base import BaseCommand

from storage import docstore


class Command(BaseCommand):
    help = "Cross-check PostgreSQL (primary index) against MongoDB (secondary documents). Exit code 1 if inconsistent."

    def add_arguments(self, p):
        p.add_argument("--repair", action="store_true", help="Delete orphans and index rows without documents; re-index checksum mismatches.")

    def handle(self, *a, **o):
        r = docstore.check_storage(repair=o["repair"])
        self.stdout.write(json.dumps(r, indent=2))
        if not r["consistent"]:
            raise SystemExit(1)
        self.stdout.write(self.style.SUCCESS("Storage is consistent."))
