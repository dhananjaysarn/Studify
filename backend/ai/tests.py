import os
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Conversation, Message


class AIChatTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_user(
            username="ai@example.com",
            email="ai@example.com",
            password="strong-password",
        )
        token = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")

    def test_chat_requires_provider_configuration(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False), patch("ai.services._providers", return_value=[]):
            response = self.client.post("/api/v1/ai/chat/", {"message": "Explain normalization"}, format="json")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(Conversation.objects.count(), 0)  # a failed first message leaves nothing behind, so a retry is clean
        self.assertEqual(Message.objects.count(), 0)

    def test_chat_requires_authentication(self):
        self.client.credentials()
        response = self.client.post("/api/v1/ai/chat/", {"message": "Explain normalization"}, format="json")
        self.assertEqual(response.status_code, 401)

    @patch("ai.views.generate_with_gemini", return_value="A real provider response")
    def test_chat_persists_conversation_and_message(self, generate):
        response = self.client.post("/api/v1/ai/chat/", {"message": "Explain normalization"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Conversation.objects.count(), 1)
        self.assertEqual(Conversation.objects.first().messages.count(), 2)
        generate.assert_called_once()

    @patch("ai.views.generate_with_gemini", return_value=("A real provider response", "interaction-1"))
    def test_conversations_are_owned_and_retrievable(self, generate):
        response = self.client.post("/api/v1/ai/chat/", {"message": "Explain normalization"}, format="json")
        conversation_id = response.data["conversation_id"]
        detail = self.client.get(f"/api/v1/ai/conversations/{conversation_id}/")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(len(detail.data["messages"]), 2)
        self.assertEqual(Conversation.objects.first().provider_interaction_id, "interaction-1")

        other = get_user_model().objects.create_user(username="other@example.com", email="other@example.com", password="test-password")
        other_token = RefreshToken.for_user(other)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {other_token.access_token}")
        self.assertEqual(self.client.get(f"/api/v1/ai/conversations/{conversation_id}/").status_code, 404)

    def test_failed_answer_in_existing_chat_removes_only_the_unanswered_question(self):
        with patch("ai.views.generate_with_gemini", return_value="First answer"):
            first = self.client.post("/api/v1/ai/chat/", {"message": "One"}, format="json")
        conversation_id = first.data["conversation_id"]
        with patch("ai.services._providers", return_value=[]):
            failed = self.client.post("/api/v1/ai/chat/", {"message": "Two", "conversation_id": conversation_id}, format="json")
        self.assertEqual(failed.status_code, 503)
        self.assertEqual(list(Conversation.objects.get(id=conversation_id).messages.values_list("content", flat=True).order_by("created_at")), ["One", "First answer"])
        with patch("ai.views.generate_with_gemini", return_value="Second answer"):  # the retry works and is not duplicated
            self.client.post("/api/v1/ai/chat/", {"message": "Two", "conversation_id": conversation_id}, format="json")
        self.assertEqual(Conversation.objects.get(id=conversation_id).messages.count(), 4)


class ToolJsonTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_user(username="t@example.com", email="t@example.com", password="strong-password")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(self.user).access_token}")

    def ask(self, text):
        with patch("ai.views.generate_ai_response", return_value=(text, "")):
            return self.client.post("/api/v1/ai/tools/", {"task": "flashcards", "input": {"topic": "OS"}}, format="json")

    def test_plain_fenced_and_chatty_json_all_work(self):
        card = '{"cards": [{"front": "a", "back": "b"}]}'
        for reply in (card, f"```json\n{card}\n```", f"Sure! Here are your flashcards:\n{card}\nHope this helps!", f"Here you go: {card}"):
            res = self.ask(reply)
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.data["result"], {"cards": [{"front": "a", "back": "b"}]}, reply)

    def test_text_without_json_is_shown_as_an_answer(self):
        res = self.ask("I cannot make cards for that.")
        self.assertEqual(res.data["result"], {"answer": "I cannot make cards for that."})
