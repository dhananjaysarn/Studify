from datetime import date

from django.contrib.auth import get_user_model
from django.core.management import call_command
from rest_framework.test import APITestCase

from accounts.models import Role, UserRole

from .models import Opportunity

User = get_user_model()


class OpportunityIntegrityTests(APITestCase):
    def setUp(self):
        self.s = User.objects.create_user("os", email="os@x.com", password="pw12345678")
        self.m = User.objects.create_user("om", email="om@x.com", password="pw12345678")
        UserRole.objects.create(user=self.m, role=Role.MODERATOR)

    def body(self, **kw):
        return {"title": "Test Scholarship", "organization": "Org", "type": "Scholarship", "official_url": "https://example.org/apply", **kw}

    def test_students_cannot_add_edit_or_delete(self):
        self.client.force_authenticate(self.s)
        self.assertEqual(self.client.post("/api/v1/opportunities/", self.body(), format="json").status_code, 403)
        o = Opportunity.objects.create(title="t", organization="o", opportunity_type="Job", official_url="https://x.org")
        self.assertEqual(self.client.patch(f"/api/v1/opportunities/{o.id}/", {"title": "hacked"}, format="json").status_code, 403)
        self.assertEqual(self.client.delete(f"/api/v1/opportunities/{o.id}/").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/opportunities/").status_code, 200)

    def test_staff_needs_second_factor_and_https_link(self):
        self.client.force_authenticate(self.m)  # no verified second factor
        self.assertEqual(self.client.post("/api/v1/opportunities/", self.body(), format="json").status_code, 403)
        self.client.force_authenticate(self.m, token={"aal": "aal2"})
        self.assertEqual(self.client.post("/api/v1/opportunities/", self.body(official_url="http://insecure.org"), format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/v1/opportunities/", self.body(official_url=""), format="json").status_code, 400)

    def test_staff_add_stamps_last_verified_today_and_client_cannot_fake_it(self):
        self.client.force_authenticate(self.m, token={"aal": "aal2"})
        r = self.client.post("/api/v1/opportunities/", self.body(last_verified="2020-01-01"), format="json")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.data["last_verified"], date.today().isoformat())

    def test_seed_is_idempotent_unverified_and_has_no_invented_deadlines(self):
        call_command("seed_official_programs"); call_command("seed_official_programs")
        qs = Opportunity.objects.all()
        self.assertGreaterEqual(qs.count(), 6)
        self.assertEqual(qs.count(), len(set(qs.values_list("title", flat=True))))
        self.assertFalse(qs.exclude(last_verified=None).exists())
        self.assertFalse(qs.exclude(deadline=None).exists())
        self.assertTrue(all(o.official_url.startswith("https://") for o in qs))
