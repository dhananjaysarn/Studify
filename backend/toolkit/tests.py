from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from .maths import can_skip, must_attend, percentage

User = get_user_model()
PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 64


class MathsTests(APITestCase):
    def test_percentage(self):
        self.assertEqual(percentage(30, 40), 75.0)
        self.assertEqual(percentage(0, 0), 0.0)

    def test_can_skip_worked_examples(self):
        # 30/40 = 75% exactly: cannot miss any. 36/40 = 90%: 36/0.75 = 48 -> 8 more lectures can be missed.
        self.assertEqual(can_skip(30, 40, 75), 0)
        self.assertEqual(can_skip(36, 40, 75), 8)
        self.assertEqual(can_skip(10, 40, 75), 0)

    def test_must_attend_worked_examples(self):
        # 20/40 = 50%. Need (20+n)/(40+n) >= .75 -> n >= 40. Verify: 60/80 = .75
        self.assertEqual(must_attend(20, 40, 75), 40)
        self.assertEqual(must_attend(30, 40, 75), 0)
        self.assertIsNone(must_attend(39, 40, 100))

    def test_skip_and_attend_are_consistent(self):
        for a, t in [(25, 40), (33, 45), (7, 10), (60, 80), (36, 40), (31, 40)]:
            n = must_attend(a, t, 75)
            self.assertGreaterEqual((a + n) / (t + n), 0.75 - 1e-9)
            if n > 0:
                self.assertLess((a + n - 1) / (t + n - 1), 0.75)
            s = can_skip(a, t, 75)
            if a / t >= 0.75:  # only meaningful while at/above target; below target the answer is 0
                self.assertGreaterEqual(a / (t + s), 0.75 - 1e-9)
                self.assertLess(a / (t + s + 1), 0.75)
            else:
                self.assertEqual(s, 0)


class AttendanceApiTests(APITestCase):
    def setUp(self):
        self.a = User.objects.create_user("a", email="a@x.com", password="pw12345678")
        self.b = User.objects.create_user("b", email="b@x.com", password="pw12345678")
        self.client.force_authenticate(self.a)

    def make(self, **kw):
        body = {"name": "Maths", "attended": 30, "total": 40, "target_percent": 75, **kw}
        return self.client.post("/api/v1/toolkit/attendance/", body, format="json")

    def test_create_returns_computed_fields(self):
        d = self.make(attended=36).data
        self.assertEqual((d["percentage"], d["can_skip"], d["must_attend"], d["status"]), (90.0, 8, 0, "safe"))

    def test_validation(self):
        self.assertEqual(self.make(attended=41).status_code, 400)
        self.assertEqual(self.make(target_percent=0).status_code, 400)
        self.assertEqual(self.make(name="  ").status_code, 400)

    def test_duplicate_subject_name_rejected(self):
        self.make()
        self.assertEqual(self.make().status_code, 400)

    def test_mark_and_undo(self):
        sid = self.make(attended=30, total=40).data["id"]
        r = self.client.post(f"/api/v1/toolkit/attendance/{sid}/mark/", {"present": False}, format="json").data
        self.assertEqual((r["attended"], r["total"]), (30, 41))
        r = self.client.post(f"/api/v1/toolkit/attendance/{sid}/undo/", {"present": False}, format="json").data
        self.assertEqual((r["attended"], r["total"]), (30, 40))
        r = self.client.post(f"/api/v1/toolkit/attendance/{sid}/mark/", {"present": True}, format="json").data
        self.assertEqual((r["attended"], r["total"]), (31, 41))

    def test_other_students_cannot_touch_my_subjects(self):
        sid = self.make().data["id"]
        self.client.force_authenticate(self.b)
        self.assertEqual(len(self.client.get("/api/v1/toolkit/attendance/").data), 0)
        self.assertEqual(self.client.delete(f"/api/v1/toolkit/attendance/{sid}/").status_code, 404)
        self.assertEqual(self.client.post(f"/api/v1/toolkit/attendance/{sid}/mark/", {"present": True}, format="json").status_code, 404)


class PhotoDoubtTests(APITestCase):
    def setUp(self):
        from django.core.cache import cache; cache.clear()
        self.client.force_authenticate(User.objects.create_user("p", email="p@x.com", password="pw12345678"))

    def send(self, data, name="q.png"):
        return self.client.post("/api/v1/ai/photo-doubt/", {"image": SimpleUploadedFile(name, data, content_type="image/png"), "question": "solve"}, format="multipart")

    def test_requires_login(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.send(PNG).status_code, 401)

    def test_missing_image(self):
        self.assertEqual(self.client.post("/api/v1/ai/photo-doubt/", {}, format="multipart").status_code, 400)

    def test_fake_image_rejected_by_content_not_name(self):
        self.assertEqual(self.send(b"<html>not an image</html>", "x.png").status_code, 400)

    def test_oversized_rejected(self):
        self.assertEqual(self.send(PNG + b"0" * (4 * 1024 * 1024)).status_code, 413)

    def test_valid_image_reaches_ai_and_returns_answer(self):
        with patch("ai.services.generate_ai_response_with_image", return_value="Step 1... x = 4") as m:
            r = self.send(PNG)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["answer"], "Step 1... x = 4")
        self.assertEqual(m.call_args[0][2], "image/png")

    def test_ai_failure_is_a_clean_503(self):
        with patch("ai.services.generate_ai_response_with_image", side_effect=ValueError("down")):
            self.assertEqual(self.send(PNG).status_code, 503)

    def test_photo_doubts_are_limited_to_10_a_minute(self):
        with patch("ai.services.generate_ai_response_with_image", return_value="ok"):
            codes = [self.send(PNG).status_code for _ in range(12)]
        self.assertEqual((codes[:10].count(200), codes[10:]), (10, [429, 429]))


class LearnerProfileTests(APITestCase):
    def setUp(self):
        self.a = User.objects.create_user("lp", email="lp@x.com", password="pw12345678")
        self.b = User.objects.create_user("lq", email="lq@x.com", password="pw12345678")
        self.client.force_authenticate(self.a)

    def test_round_trip_and_privacy(self):
        body = {"learner": {"course": "Computer Engg"}, "schedule": {"studyHours": 3}, "links": {"github": "https://github.com/x"}}
        self.assertEqual(self.client.put("/api/v1/toolkit/profile/", body, format="json").status_code, 200)
        self.assertEqual(self.client.get("/api/v1/toolkit/profile/").data["data"]["learner"]["course"], "Computer Engg")
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.get("/api/v1/toolkit/profile/").data["data"], {})

    def test_rejects_unknown_fields_bad_links_and_huge_payloads(self):
        self.assertEqual(self.client.put("/api/v1/toolkit/profile/", {"gallery": []}, format="json").status_code, 400)
        self.assertEqual(self.client.put("/api/v1/toolkit/profile/", {"links": {"x": "javascript:alert(1)"}}, format="json").status_code, 400)
        self.assertEqual(self.client.put("/api/v1/toolkit/profile/", {"learner": {"goals": "a" * 30000}}, format="json").status_code, 413)
