from django.core.management.base import BaseCommand, CommandError

from storage import backup


class Command(BaseCommand):
    help = ("Back up the database, MongoDB (if used) and uploaded files into a new folder under backups/ (BACKUP_DIR). Safe to run while the app is running. "
            "BACKUP_PASSPHRASE encrypts it, BACKUP_KEEP (default 14) sets retention, BACKUP_ALERT_WEBHOOK is told when it fails.")

    def add_arguments(self, parser):
        parser.add_argument("--out", help="folder to create the backup in (default: backups/ next to the project, or BACKUP_DIR)")
        parser.add_argument("--no-verify", action="store_true", help="skip the automatic restore check")

    def handle(self, *a, **o):
        try:
            folder = backup.create_backup(o["out"])
            self.stdout.write(f"Backup written to {folder}" + (" (encrypted)" if backup.os.getenv("BACKUP_PASSPHRASE") else " (NOT encrypted: set BACKUP_PASSPHRASE)"))
            if not o["no_verify"]:
                r = backup.verify_backup(folder)
                for name, part in r["components"].items():
                    self.stdout.write(f"  {name}: {part['status']} " + ", ".join(f"{k}={v}" for k, v in part.items() if k != "status"))
                if r["fully_verified"]:
                    self.stdout.write(self.style.SUCCESS("Restore check passed for every part."))
                else:
                    msg = "Backup written, but these parts were NOT restore-tested: " + ", ".join(r["not_verified"])
                    backup.alert(msg)
                    self.stdout.write(self.style.WARNING(msg))
        except backup.BackupError as exc:
            backup.alert(str(exc))
            raise CommandError(str(exc))
        except Exception as exc:  # noqa: BLE001 - any unexpected failure must still raise the alarm
            backup.alert(f"unexpected failure: {exc}")
            raise
