from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class AssignmentApiTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="a@example.com", email="a@example.com", password="StrongPass123")
        self.other = get_user_model().objects.create_user(username="b@example.com", email="b@example.com", password="StrongPass123")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(self.user).access_token}")

    def test_assignment_is_owned_and_can_be_completed(self):
        created = self.client.post("/api/v1/assignments/", {"title": "DBMS", "progress": 20}, format="json")
        self.assertEqual(created.status_code, 201)
        assignment_id = created.data["id"]
        completed = self.client.patch(f"/api/v1/assignments/{assignment_id}/complete/", {}, format="json")
        self.assertEqual(completed.data["progress"], 100)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(self.other).access_token}")
        self.assertEqual(self.client.get(f"/api/v1/assignments/{assignment_id}/").status_code, 404)
