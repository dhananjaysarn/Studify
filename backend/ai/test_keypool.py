"""Several keys for one service (GROQ_API_KEY=a,b,c): they take turns, and a bad or rate-limited key is skipped."""
from unittest.mock import patch

from django.test import SimpleTestCase

from .providers.base import ProviderAuthError, ProviderError
from .providers.openai_compat import OpenAICompatProvider


class Resp:
    def __init__(self, code, text="ok"):
        self.status_code, self.ok, self._t = code, code < 400, text

    def json(self):
        return {"choices": [{"message": {"content": self._t}}]}


def provider(keys="k1,k2,k3"):
    return OpenAICompatProvider("groq", "https://api.example/v1/chat/completions", keys, "m")


class KeyPoolTests(SimpleTestCase):
    def run_with(self, p, codes):
        used = []

        def fake(url, headers=None, **kw):
            used.append(headers["Authorization"].split()[-1])
            return Resp(codes[len(used) - 1] if len(used) <= len(codes) else 200)

        with patch("ai.providers.openai_compat.requests.post", fake):
            return used, p.generate("hi")

    def test_keys_take_turns(self):
        p = provider()
        order = []
        for _ in range(4):
            used, _ = self.run_with(p, [200])
            order += used
        self.assertEqual(order, ["k1", "k2", "k3", "k1"])

    def test_rate_limited_key_hands_over_to_the_next(self):
        used, (text, _) = self.run_with(provider(), [429, 200])
        self.assertEqual((used, text), (["k1", "k2"], "ok"))

    def test_rejected_key_is_dropped_for_good(self):
        p = provider("bad,good")
        used, _ = self.run_with(p, [401, 200])
        self.assertEqual(used, ["bad", "good"])
        used, _ = self.run_with(p, [200])
        self.assertEqual(used, ["good"])

    def test_all_keys_failing_raises_so_normal_failover_continues(self):
        with self.assertRaises(ProviderError):
            self.run_with(provider("a,b"), [429, 429])
        with self.assertRaises(ProviderAuthError):
            self.run_with(provider("a,b"), [401, 401])
        with self.assertRaises(ProviderAuthError):  # and afterwards no request is wasted on dead keys
            p = provider("a")
            self.run_with(p, [401])
            self.run_with(p, [200])

    def test_single_and_keyless_providers_still_work(self):
        self.assertEqual(self.run_with(provider("only"), [200])[0], ["only"])
        p = OpenAICompatProvider("free", "https://x/v1/chat/completions", "", "m")
        with patch("ai.providers.openai_compat.requests.post", lambda *a, **k: Resp(200, "hello")):
            self.assertEqual(p.generate("hi")[0], "hello")
