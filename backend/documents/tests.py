import shutil
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase
import tempfile


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())  # test uploads must never land in the real media folder
class UploadSafetyTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(get_user_model().objects.create_user("up", email="up@x.com", password="pw12345678"))

    def upload(self, name, data, content_type):
        return self.client.post("/api/v1/documents/", {"file": SimpleUploadedFile(name, data, content_type=content_type), "subject": "OS"}, format="multipart")

    def test_real_text_and_pdf_files_are_accepted(self):
        self.assertEqual(self.upload("notes.txt", "Deadlock means waiting forever.".encode(), "text/plain").status_code, 201)
        self.assertEqual(self.upload("book.pdf", b"%PDF-1.7\n1 0 obj\n", "application/pdf").status_code, 201)

    def test_a_file_that_lies_about_its_type_is_rejected(self):
        fake_pdf = self.upload("evil.pdf", b"<html><script>alert(1)</script></html>", "application/pdf")
        self.assertEqual(fake_pdf.status_code, 400)
        self.assertIn("not a real PDF", str(fake_pdf.json()))
        binary_as_text = self.upload("evil.txt", b"MZ\x90\x00\x03\x00\x00\x00", "text/plain")
        self.assertEqual(binary_as_text.status_code, 400)

    def test_other_types_and_big_files_are_rejected(self):
        self.assertEqual(self.upload("x.exe", b"MZ", "application/x-msdownload").status_code, 400)
        self.assertEqual(self.upload("big.txt", b"a" * (10 * 1024 * 1024 + 1), "text/plain").status_code, 400)


MEDIA = tempfile.mkdtemp()


@override_settings(MEDIA_ROOT=MEDIA)
class DocumentFileSafetyTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(MEDIA, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        self.client.force_authenticate(get_user_model().objects.create_user("doc", password="x"))
        upload = SimpleUploadedFile("a.txt", b"hello", content_type="text/plain")
        self.doc = self.client.post("/api/v1/documents/", {"file": upload}, format="multipart").data
        self.url = f"/api/v1/documents/{self.doc['id']}/"

    def test_patch_cannot_replace_the_checked_file(self):
        bad = SimpleUploadedFile("x.html", b"<script></script>", content_type="text/html")
        self.client.patch(self.url, {"file": bad}, format="multipart")
        self.assertNotIn(".html", self.client.get(self.url).data["file"])

    def test_subject_can_still_be_edited(self):
        r = self.client.patch(self.url, {"subject": "Maths"}, format="multipart")
        self.assertEqual((r.status_code, r.data["subject"]), (200, "Maths"))

    def test_delete_removes_the_stored_file(self):
        from .models import Document
        path = Document.objects.get(pk=self.doc["id"]).file.path
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.client.delete(self.url).status_code, 204)
        import os
        self.assertFalse(os.path.exists(path))


def _pdf(text):
    """A tiny valid one-page PDF built by hand."""
    stream = f"BT /F1 12 Tf 20 100 Td ({text}) Tj ET".encode() if text else b""
    objs = [b"<</Type/Catalog/Pages 2 0 R>>", b"<</Type/Pages/Kids[3 0 R]/Count 1>>",
            b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
            b"<</Length %d>>stream\n%s\nendstream" % (len(stream), stream), b"<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"]
    out, offsets = b"%PDF-1.4\n", []
    for n, body in enumerate(objs, 1):
        offsets.append(len(out))
        out += b"%d 0 obj%s\nendobj\n" % (n, body)
    xref = len(out)
    out += b"xref\n0 6\n0000000000 65535 f \n" + b"".join(b"%010d 00000 n \n" % o for o in offsets)
    return out + b"trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF" % xref


@override_settings(MEDIA_ROOT=MEDIA)
class PdfExtractionTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(get_user_model().objects.create_user("pdf", password="x"))

    def upload(self, raw):
        f = SimpleUploadedFile("a.pdf", raw, content_type="application/pdf")
        return self.client.post("/api/v1/documents/", {"file": f}, format="multipart").data

    def test_text_pdf_is_read(self):
        d = self.upload(_pdf("Deadlock notes"))
        self.assertEqual((d["status"], d["text_content"]), ("COMPLETED", "Deadlock notes"))

    def test_scanned_pdf_says_why(self):
        d = self.upload(_pdf(""))
        self.assertEqual(d["status"], "FAILED")
        self.assertIn("Scanned", d["error"])

    def test_broken_pdf_does_not_crash(self):
        self.assertEqual(self.upload(b"%PDF-1.4 garbage")["status"], "FAILED")
