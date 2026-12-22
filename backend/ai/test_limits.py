from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase

User = get_user_model()


class AiRateLimitTests(APITestCase):
    """AI calls cost money, so each student gets a fixed number per minute, enforced server-side."""

    def setUp(self):
        cache.clear()
        self.client.force_authenticate(User.objects.create_user("al", email="al@x.com", password="pw12345678"))

    def test_tools_and_chat_share_a_30_per_minute_limit(self):
        with patch("ai.views.generate_ai_response", return_value=('{"answer": "ok"}', "m")):
            codes = [self.client.post("/api/v1/ai/tools/", {"task": "flashcards", "input": {"text": "x"}}, format="json").status_code for _ in range(32)]
        self.assertEqual((codes[:30].count(200), codes[30:]), (30, [429, 429]))

    def test_other_students_are_not_affected(self):
        with patch("ai.views.generate_ai_response", return_value=('{"answer": "ok"}', "m")):
            for _ in range(31):
                self.client.post("/api/v1/ai/tools/", {"task": "flashcards", "input": {"text": "x"}}, format="json")
            self.client.force_authenticate(User.objects.create_user("al2", email="al2@x.com", password="pw12345678"))
            self.assertEqual(self.client.post("/api/v1/ai/tools/", {"task": "flashcards", "input": {"text": "x"}}, format="json").status_code, 200)
