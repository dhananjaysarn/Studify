from django.core.management.base import BaseCommand, CommandError

from storage import backup


class Command(BaseCommand):
    help = "Prove a backup works: checksums, then a separate restore test of the database, the uploaded files and MongoDB. Live data is not touched. Parts that could not be restored here are reported as NOT VERIFIED."

    def add_arguments(self, parser):
        parser.add_argument("folder")

    def handle(self, *a, **o):
        try:
            r = backup.verify_backup(o["folder"])
        except backup.BackupError as exc:
            backup.alert(str(exc))
            raise CommandError(str(exc))
        self.stdout.write(f"Backup from {r['created']}" + (" (encrypted)" if r["encrypted"] else ""))
        for name, part in r["components"].items():
            self.stdout.write(f"  {name}: {part['status']} " + ", ".join(f"{k}={v}" for k, v in part.items() if k != "status"))
        for n in r["notes"]:
            self.stdout.write(self.style.WARNING(f"  note: {n}"))
        if not r["fully_verified"]:
            raise CommandError("Not fully verified: " + ", ".join(r["not_verified"]) + ". Run this where mongorestore is installed.")
        self.stdout.write(self.style.SUCCESS("Every part of this backup restored and matched."))
