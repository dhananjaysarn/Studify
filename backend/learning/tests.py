from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class LearningApiTests(APITestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(username="learn@example.com", email="learn@example.com", password="StrongPass123")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def test_note_favorite(self):
        note = self.client.post("/api/v1/notes/", {"title": "Normalization", "content": "1NF"}, format="json")
        self.assertEqual(note.status_code, 201)
        favorite = self.client.patch(f"/api/v1/notes/{note.data['id']}/favorite/", {}, format="json")
        self.assertTrue(favorite.data["favorite"])

    def test_paper_attempts_and_saved_papers_are_persisted_per_user(self):
        attempt = self.client.post(
            "/api/v1/paper-attempts/",
            {
                "paper_id": "os-2024",
                "payload": {
                    "paperId": "os-2024",
                    "totalMarks": 10,
                    "percentage": 99,
                    "evaluations": {"q1": {"marksObtained": 8, "maxMarks": 10}},
                },
            },
            format="json",
        )
        self.assertEqual(attempt.status_code, 201)
        self.assertEqual(self.client.get("/api/v1/paper-attempts/").data[0]["paper_id"], "os-2024")
        self.assertEqual(attempt.data["payload"]["percentage"], 80.0)

        saved = self.client.post("/api/v1/saved-papers/toggle/", {"paper_id": "os-2024"}, format="json")
        self.assertEqual(saved.status_code, 201)
        self.assertTrue(saved.data["saved"])
        unsaved = self.client.post("/api/v1/saved-papers/toggle/", {"paper_id": "os-2024"}, format="json")
        self.assertFalse(unsaved.data["saved"])

    def test_practical_submission_is_upserted(self):
        created = self.client.post(
            "/api/v1/practical-submissions/",
            {"practical_id": "lab-1", "code": "print('ok')", "status": "draft"},
            format="json",
        )
        self.assertEqual(created.status_code, 200)
        updated = self.client.post(
            "/api/v1/practical-submissions/",
            {"practical_id": "lab-1", "output": "ok", "status": "passed"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["status"], "passed")
