from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Exam


class ExamApiTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="exam@example.com",
            email="exam@example.com",
            password="Strong-password-123",
        )
        self.other = get_user_model().objects.create_user(
            username="other-exam@example.com",
            email="other-exam@example.com",
            password="Strong-password-123",
        )
        token = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")

    def test_exam_crud_is_scoped_to_authenticated_student(self):
        response = self.client.post(
            "/api/v1/exams/",
            {"subject": "Operating Systems", "exam_type": "Mid-term", "progress": 50},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        exam = Exam.objects.get()

        other_token = RefreshToken.for_user(self.other)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {other_token.access_token}")
        self.assertEqual(self.client.get(f"/api/v1/exams/{exam.id}/").status_code, 404)

    def test_attempt_validates_score_and_persists(self):
        exam = Exam.objects.create(student=self.user, subject="Databases")
        response = self.client.post(
            f"/api/v1/exams/{exam.id}/attempts/",
            {"score": 8, "total": 10, "answers": {"1": "B"}},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["percentage"], 80.0)

        invalid = self.client.post(
            f"/api/v1/exams/{exam.id}/attempts/",
            {"score": 11, "total": 10},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)
