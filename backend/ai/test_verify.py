"""Verify mode: several providers answer, one reviewer writes the final answer, and it never does worse than normal mode."""
from unittest.mock import patch

from django.test import SimpleTestCase
from rest_framework.test import APITestCase

from . import services
from .providers.base import ProviderError


class Fake:
    supports_image = True
    model = "fake"

    def __init__(self, answer=None, fail=False):
        self.answer, self.fail, self.calls = answer, fail, []

    def generate(self, prompt, previous=""):
        self.calls.append(prompt)
        if self.fail:
            raise ProviderError("boom", cooldown=1)
        return self.answer(prompt) if callable(self.answer) else self.answer, ""


def chain(*providers):
    return [(f"p{i}", (lambda p=p: p)) for i, p in enumerate(providers)]


class VerifyTests(SimpleTestCase):
    def setUp(self):
        services._state.clear()

    def run_verify(self, *providers):
        with patch.object(services, "_providers", return_value=chain(*providers)):
            return services.generate_verified_response("What is 2+2?")

    def test_reviewer_sees_every_draft_and_its_answer_is_final(self):
        reviewer = lambda prompt: "FINAL: 4" if "DRAFT 1" in prompt and "DRAFT 2" in prompt else "4"  # noqa: E731
        a, b = Fake(reviewer), Fake(reviewer)
        text, _ = self.run_verify(a, b)
        self.assertEqual(text, "FINAL: 4")

    def test_one_broken_provider_still_gives_an_answer(self):
        text, _ = self.run_verify(Fake(fail=True), Fake("4"), Fake("4"))
        self.assertTrue(text)

    def test_single_provider_uses_normal_path(self):
        with patch.object(services, "generate_ai_response", return_value=("normal", "")) as normal:
            with patch.object(services, "_providers", return_value=chain(Fake("x"))):
                self.assertEqual(services.generate_verified_response("q"), ("normal", ""))
        normal.assert_called_once()

    def test_reviewer_failure_falls_back_to_best_draft(self):
        a, b = Fake("short"), Fake("a much longer and more complete draft")
        with patch.object(services, "_run", side_effect=ProviderError("down", cooldown=0)):
            text, _ = self.run_verify(a, b)
        self.assertEqual(text, "a much longer and more complete draft")


class VerifyWantedTests(SimpleTestCase):
    def test_accuracy_critical_tasks_are_verified_and_others_are_not(self):
        from .views import verify_wanted
        self.assertTrue(verify_wanted("paper_answers", None))
        self.assertFalse(verify_wanted("flashcards", None))
        self.assertTrue(verify_wanted("flashcards", True))
        with patch.dict("os.environ", {"AI_VERIFY_TASKS": ""}):
            self.assertFalse(verify_wanted("paper_answers", None))


class ToolsUseVerifyTests(APITestCase):
    def test_doubt_goes_through_verified_mode_and_flashcards_do_not(self):
        from django.contrib.auth import get_user_model
        self.client.force_authenticate(get_user_model().objects.create_user("vt", email="vt@x.com", password="pw12345678"))
        with patch("ai.views.generate_verified_response", return_value=('{"answer": "checked"}', "")) as verified, \
                patch("ai.views.generate_ai_response", return_value=('{"answer": "plain"}', "")) as plain:
            self.assertEqual(self.client.post("/api/v1/ai/tools/", {"task": "doubt", "input": {"text": "x"}}, format="json").json()["result"]["answer"], "checked")
            self.assertEqual(self.client.post("/api/v1/ai/tools/", {"task": "flashcards", "input": {"text": "x"}}, format="json").json()["result"]["answer"], "plain")
        verified.assert_called_once(); plain.assert_called_once()
