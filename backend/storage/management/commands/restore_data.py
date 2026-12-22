from django.core.management.base import BaseCommand, CommandError

from storage import backup


class Command(BaseCommand):
    help = "DANGER: replace the live data with a backup. Needs --yes-overwrite. Run verify_backup first, and take a fresh backup_data before restoring."

    def add_arguments(self, parser):
        parser.add_argument("folder")
        parser.add_argument("--yes-overwrite", action="store_true", help="I understand the current data will be replaced")

    def handle(self, *a, **o):
        if not o["yes_overwrite"]:
            raise CommandError("This replaces the live data. Re-run with --yes-overwrite if that is what you want (take a backup first: npm run backup).")
        try:
            done = backup.restore_backup(o["folder"])
        except backup.BackupError as exc:
            raise CommandError(str(exc))
        self.stdout.write(self.style.SUCCESS("Restored: " + ", ".join(done)))
