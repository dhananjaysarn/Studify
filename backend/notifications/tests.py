from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from .models import Notification


class NotificationApiTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="notify@example.com", email="notify@example.com", password="StrongPass123")
        self.other = get_user_model().objects.create_user(username="other-notify@example.com", email="other-notify@example.com", password="StrongPass123")
        self.notification = Notification.objects.create(student=self.user, notification_type="assignment", title="Due", message="Due soon")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(self.user).access_token}")

    def test_unread_and_ownership(self):
        self.assertEqual(self.client.get("/api/v1/notifications/unread_count/").data["count"], 1)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(self.other).access_token}")
        self.assertEqual(self.client.get(f"/api/v1/notifications/{self.notification.id}/").status_code, 404)
