"""Token counting, cost, daily quota and privacy of the usage log."""
import os
from decimal import Decimal
from unittest import mock

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from accounts.models import UserRole
from ai import services, usage
from ai.models import AIUsage

User = get_user_model()


class Fake:
    name = "groq"
    model = "m1"

    def generate(self, prompt, previous_interaction_id=""):
        usage.note(120, 30)
        return "answer text", ""


class NoCounts(Fake):
    def generate(self, prompt, previous_interaction_id=""):
        return "x" * 80, ""


class UsageTracking(APITestCase):
    def setUp(self):
        self.u = User.objects.create_user("u", password="x")
        self.client.force_authenticate(self.u)
        services._state.clear()

    def run_with(self, provider):
        with mock.patch.object(services, "_providers", return_value=[("groq", lambda: provider)]):
            usage.bind(self.u)
            return services.generate_ai_response("hello world prompt")

    def test_real_counts_and_cost(self):
        with mock.patch.dict(os.environ, {"AI_PRICE_GROQ_IN": "1.0", "AI_PRICE_GROQ_OUT": "2.0"}):
            self.assertEqual(self.run_with(Fake())[0], "answer text")
        row = AIUsage.objects.get()
        self.assertEqual((row.student_id, row.provider, row.prompt_tokens, row.completion_tokens, row.estimated), (self.u.id, "groq", 120, 30, False))
        self.assertEqual(row.cost_usd, Decimal("0.000180"))

    def test_estimate_is_flagged(self):
        self.run_with(NoCounts())
        row = AIUsage.objects.get()
        self.assertTrue(row.estimated)
        self.assertEqual(row.completion_tokens, 20)

    def test_quota_blocks_with_429_and_other_students_are_unaffected(self):
        AIUsage.objects.create(student=self.u, provider="groq", prompt_tokens=150, completion_tokens=60)
        with mock.patch.dict(os.environ, {"AI_DAILY_TOKEN_QUOTA": "200"}):
            r = self.client.post("/api/v1/ai/chat/", {"message": "hi"}, format="json")
            self.assertEqual(r.status_code, 429)
            self.client.force_authenticate(User.objects.create_user("o", password="x"))
            with mock.patch("ai.views.generate_ai_response", return_value=("ok", "")):
                self.assertEqual(self.client.post("/api/v1/ai/chat/", {"message": "hi"}, format="json").status_code, 201)

    def test_usage_endpoint_scopes(self):
        AIUsage.objects.create(student=self.u, provider="groq", prompt_tokens=5, completion_tokens=5)
        other = User.objects.create_user("o2", password="x")
        AIUsage.objects.create(student=other, provider="gemini", prompt_tokens=100, completion_tokens=100)
        mine = self.client.get("/api/v1/ai/usage/").data
        self.assertEqual((mine["calls"], mine["today_tokens"]), (1, 10))
        self.assertEqual(self.client.get("/api/v1/ai/usage/?scope=all").status_code, 403)
        UserRole.objects.update_or_create(user=self.u, defaults={"role": "admin"})
        self.assertEqual(self.client.get("/api/v1/ai/usage/?scope=all").data["calls"], 2)

    def test_log_has_no_prompt_or_answer_fields(self):
        names = {f.name for f in AIUsage._meta.get_fields()}
        self.assertFalse(names & {"prompt", "answer", "content", "text"})
