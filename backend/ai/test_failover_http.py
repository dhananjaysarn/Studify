"""End-to-end failover over real HTTP: tiny fake AI servers (fast, slow, broken, rate-limited) behind the real /ai/chat/ endpoint."""
import json
import os
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from . import services
from .models import Conversation, Message


def fake_ai(status=200, delay=0.0, answer="ok", body=None):
    hits = []

    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            payload = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            hits.append(payload)
            time.sleep(delay)
            data = json.dumps(body if body is not None else {"choices": [{"message": {"content": answer}}]}).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}/v1", hits


class FailoverOverHttpTests(APITestCase):
    def setUp(self):
        cache.clear()
        services._state.clear()
        self.servers = []
        user = get_user_model().objects.create_user(username="f@example.com", email="f@example.com", password="strong-password")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def tearDown(self):
        for server in self.servers:
            server.shutdown()

    def start(self, **kw):
        server, url, hits = fake_ai(**kw)
        self.servers.append(server)
        return url, hits

    def env(self, **urls):
        env = {"AI_PROVIDER": "auto", "AI_PROVIDER_ORDER": "", "GEMINI_API_KEY": "", "AI_COMPAT_URL": "", "AI_COMPAT_KEY": "",
               "AI_HEDGE_SECONDS": "1", "AI_COMPAT_TIMEOUT_SECONDS": "8", "AI_FREE_URL": "http://127.0.0.1:9/none"}
        for name, url in urls.items():
            env[f"{name.upper()}_API_KEY"] = "key"
            env[f"{name.upper()}_API_URL"] = url
        return patch.dict(os.environ, env)

    def chat(self, text="What is deadlock?"):
        started = time.time()
        res = self.client.post("/api/v1/ai/chat/", {"message": text}, format="json")
        return res, time.time() - started

    def test_broken_first_provider_hands_over_instantly(self):
        broken, broken_hits = self.start(status=404, body={"error": "not found"})
        good, _ = self.start(answer="Deadlock is a circular wait.")
        with self.env(nvidia=broken, groq=good):
            res, took = self.chat()
        self.assertEqual(res.status_code, 201)
        self.assertIn("circular wait", res.data["message"]["content"])
        self.assertLess(took, 1.5)
        self.assertEqual(len(broken_hits), 1)

    def test_slow_provider_is_overtaken_by_the_backup(self):
        slow, _ = self.start(delay=4, answer="slow answer")
        fast, _ = self.start(answer="fast answer")
        with self.env(nvidia=slow, groq=fast):
            res, took = self.chat()
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["message"]["content"], "fast answer")
        self.assertLess(took, 2.5)  # about 1s hedge, not the 4s the slow one needs

    def test_rate_limited_provider_is_skipped_on_the_next_question(self):
        limited, limited_hits = self.start(status=429, body={"error": "slow down"})
        good, _ = self.start(answer="from backup")
        with self.env(nvidia=limited, groq=good):
            first, _ = self.chat("one")
            second, _ = self.chat("two")
        self.assertEqual((first.status_code, second.status_code), (201, 201))
        self.assertEqual(len(limited_hits), 1)  # cooling down: the second question did not retry it

    def test_empty_and_garbage_answers_count_as_failures(self):
        empty, _ = self.start(answer="   ")
        garbage, _ = self.start(body={"unexpected": True})
        good, _ = self.start(answer="real answer")
        with self.env(nvidia=empty, groq=garbage, cerebras=good):
            res, _ = self.chat()
        self.assertEqual(res.data["message"]["content"], "real answer")

    def test_everything_down_gives_clean_503_and_a_clean_retry(self):
        down1, _ = self.start(status=500, body={})
        down2, _ = self.start(status=503, body={})
        with self.env(nvidia=down1, groq=down2):
            res, _ = self.chat()
        self.assertEqual(res.status_code, 503)
        self.assertEqual((Conversation.objects.count(), Message.objects.count()), (0, 0))
        good, _ = self.start(answer="back again")
        services._state.clear()
        with self.env(nvidia=good):
            res, _ = self.chat()
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Message.objects.count(), 2)

    def test_long_answers_are_not_cut_and_tools_return_structured_json(self):
        cards = {"cards": [{"front": f"q{i}", "back": "a" * 200} for i in range(25)]}
        good, hits = self.start(answer="Here you go:\n```json\n" + json.dumps(cards) + "\n```")
        with self.env(nvidia=good):
            res = self.client.post("/api/v1/ai/tools/", {"task": "flashcards", "input": {"topic": "OS"}}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data["result"]["cards"]), 25)
        self.assertEqual(hits[0]["max_tokens"], 2048)
