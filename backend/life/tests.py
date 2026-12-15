from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

User = get_user_model()


class LifeTests(APITestCase):
    def setUp(self):
        self.a = User.objects.create_user("a", email="a@x.com", password="pw12345678")
        self.b = User.objects.create_user("b", email="b@x.com", password="pw12345678")
        self.client.force_authenticate(self.a)

    def test_requires_login(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/v1/life/habits/").status_code, 401)

    def test_habit_checkin_toggle_and_streak(self):
        h = self.client.post("/api/v1/life/habits/", {"name": "Read", "kind": "habit", "target_per_week": 5}, format="json").data
        r = self.client.post(f"/api/v1/life/habits/{h['id']}/checkin/")
        self.assertTrue(r.data["done_today"]); self.assertEqual(r.data["streak"], 1)
        r = self.client.post(f"/api/v1/life/habits/{h['id']}/checkin/")
        self.assertFalse(r.data["done_today"]); self.assertEqual(r.data["streak"], 0)

    def test_users_cannot_see_or_change_each_others_data(self):
        e = self.client.post("/api/v1/life/expenses/", {"amount": "50.00", "category": "Food", "date": "2026-11-20"}, format="json").data
        self.client.force_authenticate(self.b)
        self.assertEqual(len(self.client.get("/api/v1/life/expenses/").data), 0)
        self.assertEqual(self.client.delete(f"/api/v1/life/expenses/{e['id']}/").status_code, 404)
        self.assertEqual(self.client.patch(f"/api/v1/life/expenses/{e['id']}/", {"amount": "1"}, format="json").status_code, 404)

    def test_validation(self):
        self.assertEqual(self.client.post("/api/v1/life/expenses/", {"amount": "-5", "date": "2026-11-20"}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/v1/life/wellness/", {"date": "2026-11-20", "mood": 9, "stress": 2}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/v1/life/habits/", {"name": "X", "target_per_week": 9}, format="json").status_code, 400)

    def test_one_wellness_entry_per_day(self):
        ok = {"date": "2026-11-20", "mood": 4, "stress": 2}
        self.assertEqual(self.client.post("/api/v1/life/wellness/", ok, format="json").status_code, 201)
        self.assertEqual(self.client.post("/api/v1/life/wellness/", ok, format="json").status_code, 409)
