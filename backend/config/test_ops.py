import json
import logging
from unittest import mock

from django.contrib.auth import get_user_model
from django.test import SimpleTestCase
from rest_framework.test import APITestCase

from config import ops


class LogSafety(SimpleTestCase):
    def test_secrets_are_redacted(self):
        for raw in ("Authorization: Bearer abcdefghijklmnop", "password=hunter2xyz", "token: eyJhbGciOi.eyJzdWIiOiIx.SflKxwRJSM", "key=AIzaSyA1234567890abcdefghijkl", "using sk-abcdefghijklmnopqrstu"):
            out = ops.redact(raw)
            self.assertIn("[redacted]", out, raw)
            self.assertNotIn("hunter2", out)
            self.assertNotIn("abcdefghijklmnop", out)

    def test_json_lines_carry_request_id_and_redacted_text(self):
        rec = logging.LogRecord("studify.x", logging.WARNING, "f", 1, "login password=secret123 failed", (), None)
        token = ops.request_id_var.set("req-12345678")
        try:
            ops.RedactFilter().filter(rec)
            line = json.loads(ops.JsonFormatter().format(rec))
        finally:
            ops.request_id_var.reset(token)
        self.assertEqual(line["request_id"], "req-12345678")
        self.assertNotIn("secret123", line["msg"])


class Requests(APITestCase):
    def setUp(self):
        from django.core.cache import cache

        cache.clear()  # the route sweep makes hundreds of anonymous calls; their rate-limit counters must not leak in

    def test_request_id_header_and_safe_echo(self):
        r = self.client.get("/health/")
        self.assertEqual(len(r["X-Request-ID"]), 32)
        r = self.client.get("/health/", HTTP_X_REQUEST_ID="trace-abcdef123456")
        self.assertEqual(r["X-Request-ID"], "trace-abcdef123456")
        r = self.client.get("/health/", HTTP_X_REQUEST_ID="bad id\r\nX: y")
        self.assertNotIn("bad", r["X-Request-ID"])

    def test_failed_login_is_logged_without_the_password(self):
        get_user_model().objects.create_user("l", email="l@x.io", password="Abcdef1!")
        with self.assertLogs("studify.security", "WARNING") as cm:
            self.client.post("/api/v1/auth/login/", {"email": "l@x.io", "password": "WrongPass1!"}, format="json")
        joined = " ".join(cm.output)
        self.assertIn("login_failed", joined)
        self.assertNotIn("WrongPass1", joined)

    def test_readiness_reports_components_and_hides_errors(self):
        ops._cache.update(at=0, value=None)
        r = self.client.get("/health/ready/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["checks"]["database"], "ok")
        self.assertIn(r.data["status"], ("ok", "degraded"))
        self.assertEqual(set(r.data), {"status", "checks"})

    def test_readiness_503_when_database_down(self):
        ops._cache.update(at=0, value=None)
        with mock.patch.object(ops, "_check_database", side_effect=RuntimeError("secret host db.internal")):
            r = self.client.get("/health/ready/")
        self.assertEqual(r.status_code, 503)
        self.assertNotIn("db.internal", json.dumps(r.data))
        ops._cache.update(at=0, value=None)

    def test_redis_down_is_degraded_not_down(self):
        ops._cache.update(at=0, value=None)
        with mock.patch.dict("os.environ", {"REDIS_URL": "redis://127.0.0.1:1/0"}):
            r = self.client.get("/health/ready/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual((r.data["status"], r.data["checks"]["redis"]), ("degraded", "down"))
        ops._cache.update(at=0, value=None)
