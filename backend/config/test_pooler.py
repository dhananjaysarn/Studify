from django.test import SimpleTestCase

from config.database import database_from_url, use_transaction_pooler

URL = "postgresql://u:p@aws-0-x.pooler.supabase.com:5432/postgres"


class PoolerTests(SimpleTestCase):
    def test_web_server_uses_transaction_mode(self):
        db = use_transaction_pooler(database_from_url(URL), "/venv/bin/gunicorn")
        self.assertEqual((db["PORT"], db["CONN_MAX_AGE"]), ("6543", 0))
        self.assertIsNone(db["OPTIONS"]["prepare_threshold"])

    def test_commands_and_other_hosts_are_unchanged(self):
        for url, argv0 in ((URL, "manage.py"), ("postgresql://u:p@localhost:5432/db", "gunicorn")):
            self.assertEqual(use_transaction_pooler(database_from_url(url), argv0)["PORT"], "5432")
