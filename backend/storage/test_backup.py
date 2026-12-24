"""Backup must be provable: a backup is made, its checksums and row counts are checked, and damage is caught."""
import json
import tempfile
from pathlib import Path

from django.contrib.auth import get_user_model
from django.db import connection
from django.test import TransactionTestCase

from . import backup


class BackupTests(TransactionTestCase):  # committed data, because pg_dump reads through its own connection
    def setUp(self):
        get_user_model().objects.create_user("bk", email="bk@x.com", password="pw12345678")
        self.out = tempfile.mkdtemp()
        self.db_file = "database.sql" if connection.vendor == "sqlite" else "database.dump"

    def test_backup_is_created_and_verified(self):
        folder = backup.create_backup(self.out)
        manifest = json.loads((folder / "manifest.json").read_text())
        self.assertIn(self.db_file, manifest["files"])
        self.assertGreaterEqual(manifest["tables"]["auth_user"], 1)
        report = backup.verify_backup(folder)
        self.assertGreater(report["rows"], 0)

    def test_a_damaged_backup_is_refused(self):
        folder = backup.create_backup(self.out)
        with open(folder / self.db_file, "ab") as f:
            f.write(b"corruption")
        with self.assertRaisesRegex(backup.BackupError, "damaged"):
            backup.verify_backup(folder)

    def test_missing_manifest_and_unconfirmed_restore_are_refused(self):
        from django.core.management import call_command
        from django.core.management.base import CommandError
        with self.assertRaises(backup.BackupError):
            backup.verify_backup(Path(self.out))
        with self.assertRaisesRegex(CommandError, "yes-overwrite"):
            call_command("restore_data", self.out)


class BackupComponentTests(TransactionTestCase):
    """Each part of a backup is proven on its own; a database row count never stands in for files or MongoDB."""

    def setUp(self):
        import os
        from django.test import override_settings
        get_user_model().objects.create_user("bk2", email="bk2@x.com", password="pw12345678")
        self.out = tempfile.mkdtemp()
        self.priv, self.media = Path(tempfile.mkdtemp()), Path(tempfile.mkdtemp())
        (self.priv / "chat").mkdir()
        (self.priv / "chat" / "a.txt").write_text("hello")
        self.places = {"private_media": self.priv, "media": self.media}
        self._p = __import__("unittest.mock", fromlist=["patch"]).patch.object(backup, "_file_places", return_value=self.places)
        self._p.start()
        self.addCleanup(self._p.stop)

    def test_files_are_restored_and_rehashed(self):
        folder = backup.create_backup(self.out)
        r = backup.verify_backup(folder)
        self.assertEqual(r["components"]["files"]["status"], "verified")
        self.assertEqual(r["components"]["files"]["files"], 1)
        self.assertEqual(r["components"]["mongodb"]["status"], "none")
        self.assertTrue(r["fully_verified"])

    def test_mongo_that_cannot_be_restored_is_not_called_verified(self):
        from unittest import mock
        folder = backup.create_backup(self.out)
        manifest = json.loads((folder / "manifest.json").read_text())
        manifest["mongo"], manifest["files"]["mongo.archive"] = "dumped", backup._sha(folder / "manifest.json")
        (folder / "mongo.archive").write_bytes((folder / "manifest.json").read_bytes())
        (folder / "manifest.json").write_text(json.dumps(manifest))
        which = backup.shutil.which
        # Hide only the MongoDB tool: the PostgreSQL restore check still needs pg_restore.
        with mock.patch("storage.backup.shutil.which", side_effect=lambda tool: None if tool.startswith("mongo") else which(tool)):
            r = backup.verify_backup(folder)
        self.assertEqual(r["components"]["mongodb"]["status"], "NOT VERIFIED")
        self.assertFalse(r["fully_verified"])
        self.assertEqual(r["not_verified"], ["mongodb"])

    def test_encrypted_backup_round_trips_and_needs_the_passphrase(self):
        import os
        from unittest import mock
        with mock.patch.dict(os.environ, {"BACKUP_PASSPHRASE": "correct horse"}):
            folder = backup.create_backup(self.out)
            self.assertFalse((folder / "database.sql").exists() or (folder / "database.dump").exists())
            self.assertTrue(json.loads((folder / "manifest.json").read_text())["encrypted"])
            self.assertTrue(backup.verify_backup(folder)["fully_verified"])
        with mock.patch.dict(os.environ, {"BACKUP_PASSPHRASE": "wrong"}):
            with self.assertRaisesRegex(backup.BackupError, "decrypt"):
                backup.verify_backup(folder)
        with mock.patch.dict(os.environ, {"BACKUP_PASSPHRASE": ""}):
            with self.assertRaisesRegex(backup.BackupError, "encrypted"):
                backup.verify_backup(folder)

    def test_retention_keeps_only_the_newest(self):
        import os
        from unittest import mock
        root = Path(tempfile.mkdtemp())
        for i in range(5):
            d = root / f"studify-2026010{i}-000000"
            d.mkdir()
            (d / "manifest.json").write_text("{}")
        with mock.patch.dict(os.environ, {"BACKUP_KEEP": "2"}):
            removed = backup.prune(root)
        self.assertEqual(len(removed), 3)
        self.assertEqual(sorted(p.name for p in root.iterdir()), ["studify-20260103-000000", "studify-20260104-000000"])

    def test_failure_raises_the_alarm(self):
        import os
        from unittest import mock
        with mock.patch.dict(os.environ, {"BACKUP_ALERT_WEBHOOK": "https://hooks.example/x"}), mock.patch("requests.post") as post:
            backup.alert("disk full")
        self.assertIn("disk full", post.call_args.kwargs["json"]["text"])
        with mock.patch.dict(os.environ, {"BACKUP_ALERT_WEBHOOK": "http://insecure.example"}), mock.patch("requests.post") as post:
            backup.alert("x")
        post.assert_not_called()
