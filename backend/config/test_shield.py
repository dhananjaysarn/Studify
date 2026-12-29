from django.core.cache import cache
from django.test import SimpleTestCase


class AttackShieldTests(SimpleTestCase):
    def setUp(self):
        cache.clear()

    def tearDown(self):
        cache.clear()

    def test_probing_address_is_blocked_and_others_are_not(self):
        attacker = {"HTTP_CF_CONNECTING_IP": "203.0.113.9"}
        for path in ("/.env", "/wp-login.php", "/.git/config", "/phpmyadmin/", "/a.php"):
            self.assertEqual(self.client.get(path, **attacker).status_code, 404)
        self.assertEqual(self.client.get("/health/", **attacker).status_code, 429)
        self.assertEqual(self.client.get("/health/", HTTP_CF_CONNECTING_IP="203.0.113.10").status_code, 200)
