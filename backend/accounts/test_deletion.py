import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from career.models import Project
from documents.models import Document
from storage import docstore
from storage.models import PgDocument
from teamwork.models import ProjectMember

MEDIA = tempfile.mkdtemp()
URL = "/api/v1/auth/delete-account/"


@override_settings(MEDIA_ROOT=MEDIA)
class DeleteAccountTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(MEDIA, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        cache.clear()
        users = get_user_model().objects
        self.me = users.create_user("me", email="me@example.com", password="Right-Pass-1")
        self.other = users.create_user("other", email="other@example.com", password="x")
        self.client.force_authenticate(self.me)

    def post(self, **data):
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.post(URL, {"confirm": "DELETE", "password": "Right-Pass-1", **data}, format="json")

    def exists(self):
        return get_user_model().objects.filter(pk=self.me.pk).exists()

    def test_needs_the_right_password_and_the_word(self):
        self.assertEqual(self.post(password="wrong").status_code, 400)
        self.assertEqual(self.post(confirm="yes").status_code, 400)
        self.assertTrue(self.exists())

    def test_social_sign_in_confirms_with_email(self):
        self.me.set_unusable_password()
        self.me.save()
        self.assertEqual(self.post(email="nope@example.com").status_code, 400)
        self.assertEqual(self.post(email="ME@example.com").status_code, 204)

    def test_erases_files_documents_and_chat_but_not_other_people(self):
        doc = Document.objects.create(student=self.me, file=SimpleUploadedFile("a.txt", b"x"), filename="a.txt", size=1)
        path = doc.file.path
        docstore.put(self.me.id, "files", {"name": "f"})
        mine = docstore.put(0, "chat", {"sender": self.me.id, "text": "secret"}, key="c1")
        reply = docstore.put(0, "chat", {"sender": self.other.id, "text": "ok", "reply": {"id": mine, "text": "secret"}}, key="c1")
        docstore.put(self.other.id, "files", {"name": "keep"})
        self.assertEqual(self.post().status_code, 204)
        self.assertFalse(self.exists())
        import os
        self.assertFalse(os.path.exists(path))
        self.assertFalse(PgDocument.objects.filter(owner_id=self.me.id).exists())
        self.assertFalse(PgDocument.objects.filter(doc_id=mine).exists())
        self.assertIsNone(PgDocument.objects.get(doc_id=reply).data["reply"])
        self.assertTrue(PgDocument.objects.filter(owner_id=self.other.id).exists())

    def test_shared_project_blocks_deletion(self):
        project = Project.objects.create(student=self.me, name="Team app")
        ProjectMember.objects.create(project=project, user=self.other)
        self.assertEqual(self.post().status_code, 409)
        self.assertTrue(Project.objects.filter(pk=project.pk).exists())

    def test_staff_cannot_remove_themselves(self):
        self.me.is_staff = True
        self.me.save()
        self.assertEqual(self.post().status_code, 403)
