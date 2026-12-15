from django.core.management.base import BaseCommand

from storage import docstore


class Command(BaseCommand):
    help = "Move documents saved in the PostgreSQL fallback into MongoDB (run after MongoDB is back)."

    def handle(self, *a, **o):
        self.stdout.write(self.style.SUCCESS(f"Moved {docstore.sync_storage()} document(s) to MongoDB."))
