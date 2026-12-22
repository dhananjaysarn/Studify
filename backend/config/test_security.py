"""Safe defaults: production must never start with debug on or the public development key, and API answers carry protective headers."""
import os
import subprocess
import sys
from pathlib import Path

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from rest_framework.test import APITestCase

BACKEND = Path(__file__).resolve().parent.parent
PROBE = "import os; os.environ['DJANGO_SETTINGS_MODULE']='config.settings'; from django.conf import settings; print('DEBUG=', settings.DEBUG)"


def run_settings(**env):
    clean = {k: v for k, v in os.environ.items() if k not in ("DJANGO_DEBUG", "DJANGO_SECRET_KEY")}
    return subprocess.run([sys.executable, "-c", PROBE], cwd=BACKEND, env={**clean, **env}, capture_output=True, text=True, timeout=60)


class SafeDefaultsTests(SimpleTestCase):
    def test_production_without_a_secret_key_refuses_to_start(self):
        r = run_settings()  # nothing set: debug defaults to OFF, so the public dev key must be refused
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("DJANGO_SECRET_KEY", r.stderr)

    def test_production_with_a_secret_key_starts_with_debug_off(self):
        r = run_settings(DJANGO_SECRET_KEY="x" * 60)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("DEBUG= False", r.stdout)

    def test_local_work_can_turn_debug_on_explicitly(self):
        self.assertIn("DEBUG= True", run_settings(DJANGO_DEBUG="true").stdout)


class HeaderTests(APITestCase):
    def test_json_answers_cannot_be_rendered_framed_or_cached(self):
        self.client.force_authenticate(get_user_model().objects.create_user("hd", email="hd@x.com", password="pw12345678"))
        r = self.client.get("/api/v1/library/tracker/", HTTP_AUTHORIZATION="Bearer anything")
        self.assertIn("default-src 'none'", r["Content-Security-Policy"])
        self.assertIn("frame-ancestors 'none'", r["Content-Security-Policy"])
        self.assertEqual(r["Cache-Control"], "private, no-store")
        self.assertIn("camera=()", r["Permissions-Policy"])
        self.assertEqual(r["X-Content-Type-Options"], "nosniff")
