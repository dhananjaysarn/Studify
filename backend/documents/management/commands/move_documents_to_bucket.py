from django.core.files.base import ContentFile
from django.core.files.storage import default_storage, storages
from django.core.management.base import BaseCommand, CommandError

from documents.models import Document


class Command(BaseCommand):
    help = "One-time move of documents saved on local disk into the private bucket (set CHAT_FILES_BUCKET first). Skips files already in the bucket. Local copies are kept unless --delete-local."

    def add_arguments(self, parser):
        parser.add_argument("--delete-local", action="store_true")

    def handle(self, *a, **o):
        import os
        if not os.environ.get("CHAT_FILES_BUCKET"):
            raise CommandError("Set CHAT_FILES_BUCKET (and the AWS_* keys) first.")
        bucket, moved, missing = storages["private"], 0, 0
        for doc in Document.objects.exclude(file=""):
            name = doc.file.name
            if bucket.exists(name):
                continue
            if not default_storage.exists(name):
                missing += 1
                self.stderr.write(f"missing on disk and in bucket: document {doc.pk} ({name})")
                continue
            with default_storage.open(name, "rb") as fh:
                bucket.save(name, ContentFile(fh.read()))
            if o["delete_local"]:
                default_storage.delete(name)
            moved += 1
        self.stdout.write(self.style.SUCCESS(f"Moved {moved} document(s) to the bucket; {missing} could not be found anywhere."))
