from .models import Subject
from datetime import date
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from .models import AttendanceRecord


class AcademicsApiTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="academic@example.com", email="academic@example.com", password="StrongPass123")
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(self.user).access_token}")

    def test_attendance_is_calculated_from_records(self):
        subject = self.client.post("/api/v1/academics/subjects/", {"name": "DBMS", "code": "DBMS"}, format="json")
        self.assertEqual(subject.status_code, 201)
        for index, attended in enumerate((True, True, False, False), start=1):
            AttendanceRecord.objects.create(student=self.user, subject_id=subject.data["id"], session_date=date(2026, 1, index), attended=attended)
        response = self.client.get("/api/v1/academics/subjects/attendance/")
        self.assertEqual(response.data[0]["percentage"], 50.0)
        self.assertTrue(response.data[0]["warning"])


class ResultsAndOwnershipTests(APITestCase):
    def setUp(self):
        U = get_user_model()
        self.a = U.objects.create_user("ra", email="ra@x.com", password="pw12345678")
        self.b = U.objects.create_user("rb", email="rb@x.com", password="pw12345678")
        self.sa = Subject.objects.create(student=self.a, name="Maths", code="M1")
        self.sb = Subject.objects.create(student=self.b, name="Physics", code="P1")
        self.client.force_authenticate(self.a)

    def post(self, **kw):
        return self.client.post("/api/v1/academics/results/", {"subject": self.sa.id, "marks": 72, "total_marks": 100, "grade": "A", "semester": "3", **kw}, format="json")

    def test_create_and_list_results_with_percentage(self):
        r = self.post()
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual((r.data["percentage"], r.data["subject_name"]), (72.0, "Maths"))
        self.assertEqual(len(self.client.get("/api/v1/academics/results/").data), 1)

    def test_validation(self):
        self.assertEqual(self.post(marks=101).status_code, 400)
        self.assertEqual(self.post(marks=-1).status_code, 400)
        self.assertEqual(self.post(total_marks=0).status_code, 400)

    def test_cannot_use_someone_elses_subject(self):
        self.assertEqual(self.post(subject=self.sb.id).status_code, 400)
        t = self.client.post("/api/v1/academics/timetable/", {"subject": self.sb.id, "day": "Mon", "start_time": "09:00", "end_time": "10:00"}, format="json")
        self.assertEqual(t.status_code, 400)
        a = self.client.post("/api/v1/academics/attendance/", {"subject": self.sb.id, "session_date": "2026-11-20", "attended": True}, format="json")
        self.assertEqual(a.status_code, 400)

    def test_results_are_private(self):
        rid = self.post().data["id"]
        self.client.force_authenticate(self.b)
        self.assertEqual(len(self.client.get("/api/v1/academics/results/").data), 0)
        self.assertEqual(self.client.delete(f"/api/v1/academics/results/{rid}/").status_code, 404)
