from unittest.mock import patch

import requests
from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase


class HackathonProxyTests(APITestCase):
    url = "/api/v1/library/hackathons/"

    def setUp(self):
        cache.clear()

    def test_needs_login(self):
        self.assertIn(self.client.get(self.url).status_code, (401, 403))

    def test_source_down_gives_a_clear_flag(self):
        User = get_user_model()
        fields = {User.USERNAME_FIELD: "h@example.com", "email": "h@example.com"}
        self.client.force_authenticate(User.objects.create_user(password="Aa1!aaaa", **fields))
        with patch("library.views.requests.get", side_effect=requests.ConnectionError):
            self.assertEqual(self.client.get(self.url).data, {"hackathons": [], "unavailable": True})
