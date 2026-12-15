import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from accounts.models import Role, UserRole

from .models import PaperItem

User = get_user_model()
PDF = b"%PDF-1.4\n" + b"x" * 200
TMP = tempfile.mkdtemp()


@override_settings(MEDIA_ROOT=TMP)
class PaperLibraryTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass(); shutil.rmtree(TMP, ignore_errors=True)

    def setUp(self):
        self.a = User.objects.create_user("pa", email="pa@x.com", password="pw12345678")
        self.b = User.objects.create_user("pb", email="pb@x.com", password="pw12345678")
        self.mod = User.objects.create_user("pm", email="pm@x.com", password="pw12345678")
        UserRole.objects.create(user=self.mod, role=Role.MODERATOR)
        self.client.force_authenticate(self.a)

    def up(self, data=PDF, name="p.pdf", **kw):
        body = {"title": "OS Winter 2024", "subject": "Operating Systems", "board": "MSBTE", "year": 2024, "source": "Official board site",
                "rights_confirmed": "true", "file": SimpleUploadedFile(name, data, content_type="application/pdf"), **kw}
        return self.client.post("/api/v1/papers/", body, format="multipart")

    def test_upload_pdf_pending_then_hidden_from_others(self):
        r = self.up()
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.data["status"], "pending")
        self.client.force_authenticate(self.b)
        self.assertEqual(len(self.client.get("/api/v1/papers/").data), 0)

    def test_fake_pdf_and_oversize_rejected(self):
        self.assertEqual(self.up(data=b"<html>not pdf</html>", name="x.pdf").status_code, 400)
        self.assertEqual(self.up(data=b"%PDF-1.4" + b"0" * (10 * 1024 * 1024)).status_code, 400)

    def test_requires_rights_source_and_a_file_or_link(self):
        self.assertEqual(self.up(rights_confirmed="false").status_code, 400)
        self.assertEqual(self.up(source="").status_code, 400)
        r = self.client.post("/api/v1/papers/", {"title": "t", "subject": "s", "source": "x", "rights_confirmed": True}, format="json")
        self.assertEqual(r.status_code, 400)
        r = self.client.post("/api/v1/papers/", {"title": "t", "subject": "s", "source": "x", "rights_confirmed": True, "url": "http://insecure.com/a.pdf"}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_moderator_approval_then_visible_and_filterable(self):
        pid = self.up().data["id"]
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.post(f"/api/v1/papers/{pid}/review/", {"decision": "approved"}, format="json").status_code, 403)
        self.client.force_authenticate(self.mod, token={"aal": "aal2"})
        self.assertEqual(self.client.post(f"/api/v1/papers/{pid}/review/", {"decision": "approved"}, format="json").status_code, 200)
        self.client.force_authenticate(self.b)
        self.assertEqual(len(self.client.get("/api/v1/papers/?year=2024&board=msbte").data), 1)
        self.assertEqual(len(self.client.get("/api/v1/papers/?year=2020").data), 0)
        self.assertEqual(len(self.client.get("/api/v1/papers/?q=operating").data), 1)
        d = self.client.get("/api/v1/papers/").data[0]
        self.assertTrue(d["file_url"].endswith(".pdf") or ".pdf" in d["file_url"])

    def test_only_owner_or_moderator_can_delete(self):
        pid = self.up().data["id"]
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.delete(f"/api/v1/papers/{pid}/").status_code, 404)  # pending is invisible to b
        PaperItem.objects.filter(id=pid).update(status="approved")
        self.assertEqual(self.client.delete(f"/api/v1/papers/{pid}/").status_code, 403)
        self.client.force_authenticate(self.a)
        self.assertEqual(self.client.delete(f"/api/v1/papers/{pid}/").status_code, 204)
