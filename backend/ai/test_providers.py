import os
import time
from io import StringIO
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.management import call_command
from rest_framework.test import APITestCase
from django.test import SimpleTestCase

from . import services
from .providers.base import ProviderAuthError, ProviderError
from .providers.gemini import DEFAULT_MODELS, GeminiProvider, classify, model_chain


class ApiError(Exception):
    def __init__(self, code, message="boom"):
        super().__init__(message)
        self.code = code


class ModelChainTests(SimpleTestCase):
    def test_defaults_are_current_models_only(self):
        with patch.dict(os.environ, {"AI_MODEL": "", "AI_FALLBACK_MODELS": ""}):
            chain = model_chain()
        self.assertEqual(chain, list(DEFAULT_MODELS))
        for retired in ("gemini-1.5-flash", "gemini-2.0-flash", "gemini-2.5-flash"):
            self.assertNotIn(retired, chain)

    def test_configured_model_comes_first_without_duplicates(self):
        with patch.dict(os.environ, {"AI_MODEL": "my-model", "AI_FALLBACK_MODELS": "other, gemini-3.5-flash-lite"}):
            chain = model_chain()
        self.assertEqual(chain[:3], ["my-model", "other", "gemini-3.5-flash-lite"])
        self.assertEqual(len(chain), len(set(chain)))

    def test_classify(self):
        self.assertEqual(classify(ApiError(403)), "auth")
        self.assertEqual(classify(ApiError(400, "API key not valid. Please pass a valid API key.")), "auth")
        self.assertEqual(classify(ApiError(429)), "quota")
        self.assertEqual(classify(ApiError(404, "models/x is not found")), "missing-model")
        self.assertEqual(classify(Exception("The read operation timed out")), "timeout")
        self.assertEqual(classify(Exception("[Errno -2] Name or service not known")), "network")
        self.assertEqual(classify(ApiError(500)), "error")


class GeminiProviderTests(SimpleTestCase):
    def provider(self, client):
        with patch.dict(os.environ, {"GEMINI_API_KEY": "k", "AI_MODEL": "", "AI_FALLBACK_MODELS": "", "AI_TIMEOUT_SECONDS": "25"}), patch("google.genai.Client", return_value=client) as ctor:
            p = GeminiProvider()
        return p, ctor

    def test_uses_a_request_timeout(self):
        _, ctor = self.provider(MagicMock())
        self.assertEqual(ctor.call_args.kwargs["http_options"].timeout, 25000)

    def test_falls_back_to_next_model_when_one_is_missing_or_over_quota(self):
        client = MagicMock()
        client.models.generate_content.side_effect = [ApiError(404, "not found"), ApiError(429), MagicMock(text=" Hello ")]
        p, _ = self.provider(client)
        self.assertEqual(p.generate("hi"), ("Hello", ""))
        self.assertEqual(p.last_model, DEFAULT_MODELS[2])

    def test_rejected_key_stops_immediately(self):
        client = MagicMock()
        client.models.generate_content.side_effect = ApiError(403, "permission denied")
        p, _ = self.provider(client)
        with self.assertRaises(ProviderAuthError) as ctx:
            p.generate("hi")
        self.assertEqual(client.models.generate_content.call_count, 1)
        self.assertGreaterEqual(ctx.exception.cooldown, 300)

    def test_timeout_does_not_try_more_models(self):
        client = MagicMock()
        client.models.generate_content.side_effect = Exception("request timed out")
        p, _ = self.provider(client)
        with self.assertRaises(ProviderError):
            p.generate("hi")
        self.assertEqual(client.models.generate_content.call_count, 1)

    def test_empty_answers_are_reported(self):
        client = MagicMock()
        client.models.generate_content.return_value = MagicMock(text="")
        p, _ = self.provider(client)
        with self.assertRaises(ProviderError) as ctx:
            p.generate("hi")
        self.assertIn("empty or blocked", str(ctx.exception))


class FakeProvider:
    def __init__(self, reply=None, error=None):
        self.reply, self.error, self.calls, self.model = reply, error, 0, "fake"

    def generate(self, prompt, previous_interaction_id=""):
        self.calls += 1
        if self.error:
            raise self.error
        return self.reply, ""


class RoutingTests(SimpleTestCase):
    def setUp(self):
        services._state.clear()

    def chain(self, *named):
        return patch("ai.services._chain", return_value=[(n, (lambda p=p: p)) for n, p in named])

    def test_first_working_provider_answers(self):
        a, b = FakeProvider("from A"), FakeProvider("from B")
        with self.chain(("gemini", a), ("free", b)):
            self.assertEqual(services.generate_ai_response("hi")[0], "from A")
        self.assertEqual(b.calls, 0)

    def test_failure_falls_through_and_provider_is_skipped_next_time(self):
        bad, good = FakeProvider(error=ProviderError("down")), FakeProvider("from free")
        with self.chain(("gemini", bad), ("free", good)):
            self.assertEqual(services.generate_ai_response("1")[0], "from free")
            self.assertEqual(services.generate_ai_response("2")[0], "from free")
        self.assertEqual(bad.calls, 1)  # second request skipped the cooling-down provider
        self.assertEqual(good.calls, 2)

    def test_rejected_key_cools_down_for_ten_minutes(self):
        bad, good = FakeProvider(error=ProviderAuthError("no")), FakeProvider("ok")
        with self.chain(("gemini", bad), ("free", good)):
            services.generate_ai_response("x")
        self.assertGreater(services._state["gemini"]["until"] - time.time(), 500)

    def test_if_everything_is_cooling_down_it_still_tries(self):
        only = FakeProvider("recovered")
        services._state["free"] = {"until": time.time() + 999, "error": "old"}
        with self.chain(("free", only)):
            self.assertEqual(services.generate_ai_response("x")[0], "recovered")
        self.assertEqual(services._state["free"]["until"], 0)

    def test_all_failing_raises_value_error_with_reasons(self):
        a, b = FakeProvider(error=ProviderError("a down")), FakeProvider(error=ProviderError("b down"))
        with self.chain(("gemini", a), ("free", b)), self.assertRaises(ValueError) as ctx:
            services.generate_ai_response("x")
        self.assertIn("a down", str(ctx.exception))
        self.assertIn("b down", str(ctx.exception))

    def test_time_budget_skips_remaining_providers(self):
        class SlowFailure(FakeProvider):
            def generate(self, prompt, previous_interaction_id=""):
                time.sleep(0.05)  # longer than the 0.01 s budget below
                raise ProviderError("slow")

        late = FakeProvider("late")
        with self.chain(("gemini", SlowFailure()), ("free", late)), patch.dict(os.environ, {"AI_TOTAL_BUDGET_SECONDS": "0.01"}):
            with self.assertRaises(ValueError) as ctx:
                services.generate_ai_response("x")
        self.assertEqual(late.calls, 0)
        self.assertIn("time budget used", str(ctx.exception))

    def test_slow_provider_is_raced_by_the_next_one(self):
        class Slow(FakeProvider):
            def generate(self, prompt, previous_interaction_id=""):
                time.sleep(1.5)
                return "from slow", ""

        fast = FakeProvider("from fast")
        started = time.time()
        with self.chain(("nvidia", Slow()), ("groq", fast)), patch.dict(os.environ, {"AI_HEDGE_SECONDS": "0.5"}):
            self.assertEqual(services.generate_ai_response("x")[0], "from fast")
        self.assertLess(time.time() - started, 1.2)  # did not wait for the slow one

    def test_keyed_providers_come_before_gemini_and_urls_are_normalised(self):
        env = {"AI_PROVIDER": "auto", "AI_PROVIDER_ORDER": "", "GEMINI_API_KEY": "g", "NVIDIA_API_KEY": "n", "GROQ_API_KEY": "q",
               "NVIDIA_API_URL": "https://integrate.api.nvidia.com/v1", "AI_COMPAT_URL": "", "AI_COMPAT_KEY": ""}
        with patch.dict(os.environ, env):
            names = [n for n, _ in services._chain()]
            nvidia = services.named_from_env()["nvidia"]
        self.assertEqual(names, ["nvidia", "groq", "gemini", "free"])
        self.assertEqual(nvidia.url, "https://integrate.api.nvidia.com/v1/chat/completions")

    def test_order_can_be_changed_and_typos_do_not_lose_providers(self):
        env = {"AI_PROVIDER": "auto", "AI_PROVIDER_ORDER": "gemini,bogus", "GEMINI_API_KEY": "g", "GROQ_API_KEY": "q", "AI_COMPAT_URL": "", "AI_COMPAT_KEY": ""}
        with patch.dict(os.environ, env):
            self.assertEqual([n for n, _ in services._chain()], ["gemini", "groq", "free"])

    def test_requests_cap_the_answer_length_and_wait_long_enough_for_long_answers(self):
        from unittest.mock import MagicMock
        from ai.providers import openai_compat
        ok = MagicMock(status_code=200)
        ok.json.return_value = {"choices": [{"message": {"content": "hello"}}]}
        with patch.object(openai_compat.requests, "post", return_value=ok) as post, patch.dict(os.environ, {"GROQ_API_KEY": "k"}):
            provider = openai_compat.named_from_env()["groq"]
            self.assertEqual(provider.generate("hi")[0], "hello")
        self.assertEqual(post.call_args.kwargs["json"]["max_tokens"], 2048)  # long study plans are not cut off mid-JSON
        self.assertGreaterEqual(post.call_args.kwargs["timeout"], 30)  # a long answer from a free 70B model needs time; the hedge covers speed

    def test_chain_respects_ai_provider_setting(self):
        no_keys = {k: "" for k in os.environ if k.endswith("_API_KEY")}  # a developer's own backend/.env must not change what the test expects
        with patch.dict(os.environ, {**no_keys, "AI_PROVIDER": "free", "GEMINI_API_KEY": "k"}):
            self.assertEqual([n for n, _ in services._chain()], ["free"])
        with patch.dict(os.environ, {**no_keys, "AI_PROVIDER": "auto", "GEMINI_API_KEY": "k", "AI_COMPAT_URL": "", "AI_COMPAT_KEY": ""}):
            self.assertEqual([n for n, _ in services._chain()], ["gemini", "free"])


class StatusAndCommandTests(APITestCase):
    def setUp(self):
        cache.clear()
        services._state.clear()
        self.user = get_user_model().objects.create_user("s@x.com", "s@x.com", "Pass12345!")
        self.staff = get_user_model().objects.create_user("t@x.com", "t@x.com", "Pass12345!", is_staff=True)

    def test_status_makes_no_ai_call_and_hides_details_from_students(self):
        services._state["gemini"] = {"until": time.time() + 100, "error": "secret detail"}
        self.client.force_authenticate(self.user)
        with patch("ai.views.generate_ai_response") as ai:
            body = self.client.get("/api/v1/ai/status/").json()
        ai.assert_not_called()
        self.assertEqual([p["name"] for p in body["providers"]], ["nvidia", "groq", "cerebras", "openrouter", "compat", "gemini", "free"])
        self.assertNotIn("secret detail", str(body))
        self.client.force_authenticate(self.staff)
        self.assertIn("secret detail", str(self.client.get("/api/v1/ai/status/").json()))

    def test_ping_is_cached_for_a_minute(self):
        self.client.force_authenticate(self.user)
        with patch("ai.views.generate_ai_response", return_value=("OK", "")) as ai:
            first = self.client.get("/api/v1/ai/status/?ping=1")
            second = self.client.get("/api/v1/ai/status/?ping=1")
        self.assertEqual((first.status_code, first.json()["ok"], second.status_code), (200, True, 200))
        self.assertEqual(ai.call_count, 1)

    def test_failed_ping_is_503_with_generic_message_for_students(self):
        self.client.force_authenticate(self.user)
        with patch("ai.views.generate_ai_response", side_effect=ValueError("key abc leaked")):
            r = self.client.get("/api/v1/ai/status/?ping=1")
        self.assertEqual(r.status_code, 503)
        self.assertNotIn("abc", str(r.json()))

    def test_check_ai_command_reports_and_sets_exit_code(self):
        ok = [{"name": "free", "ok": True, "seconds": 0.4, "reply": "OK", "model": "m"}]
        bad = [{"name": "gemini", "ok": False, "seconds": 0.2, "error": "Gemini rejected the API key", "hint": "Create a fresh key"}]
        out = StringIO()
        with patch("ai.management.commands.check_ai.check_each_provider", return_value=ok):
            call_command("check_ai", stdout=out)
        self.assertIn("AI is working", out.getvalue())
        out = StringIO()
        with patch("ai.management.commands.check_ai.check_each_provider", return_value=bad), self.assertRaises(SystemExit):
            call_command("check_ai", stdout=out, stderr=StringIO())
        self.assertIn("Create a fresh key", out.getvalue())


class PhotoAndLimitsTests(SimpleTestCase):
    def setUp(self):
        services._state.clear()

    def test_photo_questions_skip_text_only_providers_and_keep_text_cooldowns_separate(self):
        from .providers.openai_compat import OpenAICompatProvider

        text_only = OpenAICompatProvider("nvidia", "http://x/chat/completions", "k", "m")  # no vision model
        reader = OpenAICompatProvider("compat", "http://y/chat/completions", "k", "m", vision_model="vm")
        reader.generate_with_image = MagicMock(return_value="photo answer")
        text_only.generate_with_image = MagicMock(side_effect=AssertionError("text-only provider must not get photos"))
        with patch("ai.services._providers", return_value=[("nvidia", lambda: text_only), ("compat", lambda: reader)]):
            self.assertEqual(services.generate_ai_response_with_image("p", b"img", "image/png"), "photo answer")
        reader.generate_with_image.side_effect = ProviderError("vision model gone")
        with patch("ai.services._providers", return_value=[("nvidia", lambda: text_only), ("compat", lambda: reader)]), self.assertRaises(ProviderError):
            services.generate_ai_response_with_image("p", b"img", "image/png")
        self.assertIn("compat:image", services._state)
        self.assertNotIn("compat", services._state)  # text chat is not affected by a failed photo call

    def test_requests_carry_an_output_limit_and_the_vision_model(self):
        from .providers.openai_compat import OpenAICompatProvider

        provider = OpenAICompatProvider("groq", "http://x/chat/completions", "k", "text-model", vision_model="vision-model", max_tokens=2048)
        response = MagicMock(ok=True, status_code=200)
        response.json.return_value = {"choices": [{"message": {"content": "hi"}}]}
        with patch("ai.providers.openai_compat.requests.post", return_value=response) as post:
            provider.generate("hello")
            provider.generate_with_image("look", b"png", "image/png")
        first, second = (c.kwargs["json"] for c in post.call_args_list)
        self.assertEqual((first["model"], first["max_tokens"]), ("text-model", 2048))
        self.assertEqual(second["model"], "vision-model")

    def test_long_answers_get_time_and_base_urls_are_completed(self):
        from .providers.openai_compat import compat_timeout

        with patch.dict(os.environ, {"AI_COMPAT_TIMEOUT_SECONDS": ""}):
            self.assertGreaterEqual(compat_timeout(), 30)
