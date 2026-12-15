from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from .models import Opportunity


class OpportunityApiTests(APITestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(username="op@example.com", email="op@example.com", password="StrongPass123")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")
        self.opportunity = Opportunity.objects.create(
            title="Student internship", organization="Studify", opportunity_type="Internship"
        )

    def test_save_is_idempotent(self):
        first = self.client.post(f"/api/v1/opportunities/{self.opportunity.id}/save/")
        second = self.client.post(f"/api/v1/opportunities/{self.opportunity.id}/save/")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 201)
        self.assertEqual(self.opportunity.applications.count(), 1)
