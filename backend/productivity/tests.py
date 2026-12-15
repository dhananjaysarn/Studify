from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class ProductivityApiTests(APITestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(username="goal@example.com", email="goal@example.com", password="StrongPass123")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")

    def test_goal_and_task_actions(self):
        goal = self.client.post("/api/v1/goals/", {"title": "Finish project"}, format="json")
        self.assertEqual(goal.status_code, 201)
        done = self.client.patch(f"/api/v1/goals/{goal.data['id']}/complete/", {}, format="json")
        self.assertEqual(done.data["status"], "completed")
        task = self.client.post("/api/v1/tasks/", {"title": "Revise"}, format="json")
        toggled = self.client.patch(f"/api/v1/tasks/{task.data['id']}/toggle/", {}, format="json")
        self.assertTrue(toggled.data["completed"])
