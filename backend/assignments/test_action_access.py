"""One student must not reach another student's records through custom actions."""
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from assignments.models import Assignment
from exams.models import Exam
from learning.models import Note, StudyMaterial


class CustomActionAccessTests(APITestCase):
    def test_other_student_gets_404(self):
        User = get_user_model()
        fields = {User.USERNAME_FIELD: "owner@example.com"}
        other = {User.USERNAME_FIELD: "other@example.com"}
        if User.USERNAME_FIELD != "email":
            fields["email"], other["email"] = "owner@example.com", "other@example.com"
        owner = User.objects.create_user(password="Aa1!aaaa", **fields)
        intruder = User.objects.create_user(password="Aa1!aaaa", **other)

        def make(model, **extra):
            values = {"student": owner}
            for f in model._meta.fields:
                if f.name in values or f.primary_key or f.has_default() or f.null or f.blank or getattr(f, "auto_now", False) or getattr(f, "auto_now_add", False):
                    continue
                kind = f.get_internal_type()
                values[f.name] = {"DateField": "2027-01-01", "DateTimeField": "2027-01-01T00:00:00Z", "TimeField": "10:00"}.get(kind, 1 if "Integer" in kind or kind == "DecimalField" else "x")
            values.update(extra)
            return model.objects.create(**values)

        a, e = make(Assignment), make(Exam)
        n, m = make(Note), make(StudyMaterial)
        self.client.force_authenticate(intruder)
        calls = [
            ("patch", f"assignments/{a.pk}/complete/"),
            ("get", f"assignments/{a.pk}/submission/"),
            ("patch", f"assignments/{a.pk}/submission/"),
            ("get", f"exams/{e.pk}/attempts/"),
            ("post", f"exams/{e.pk}/attempts/"),
            ("patch", f"notes/{n.pk}/favorite/"),
            ("patch", f"materials/{m.pk}/save/"),
        ]
        for method, path in calls:
            with self.subTest(method=method, path=path):
                self.assertEqual(getattr(self.client, method)(f"/api/v1/{path}", {}, format="json").status_code, 404)
        # Control: the owner reaches the same routes, so the 404s above are access checks and not wrong URLs.
        self.client.force_authenticate(owner)
        for method, path in calls:
            if method != "post":
                with self.subTest(owner=path, method=method):
                    self.assertEqual(getattr(self.client, method)(f"/api/v1/{path}", {}, format="json").status_code, 200)
