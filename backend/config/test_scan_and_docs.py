"""Virus scan hook (fake clamd server) and document storage choice."""
import os
import socket
import struct
import threading
from unittest import mock

from django.core.files.base import ContentFile
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase
from rest_framework.test import APITestCase
from django.contrib.auth import get_user_model

from config import scan


def fake_clamd(verdict: bytes):
    srv = socket.socket()
    srv.bind(("127.0.0.1", 0))
    srv.listen(1)
    seen = {}

    def run():
        c, _ = srv.accept()
        buf = b""
        assert c.recv(10) == b"zINSTREAM\0"
        while True:
            head = b""
            while len(head) < 4:
                head += c.recv(4 - len(head))
            n = struct.unpack("!I", head)[0]
            if n == 0:
                break
            got = b""
            while len(got) < n:
                got += c.recv(n - len(got))
            buf += got
        seen["data"] = buf
        c.sendall(verdict + b"\0")
        c.close()
        srv.close()

    threading.Thread(target=run, daemon=True).start()
    return srv.getsockname()[1], seen


class ScanTests(SimpleTestCase):
    def test_off_by_default(self):
        with mock.patch.dict(os.environ, {"CLAMD_HOST": ""}):
            scan.scan(b"anything")

    def test_clean_and_infected(self):
        port, seen = fake_clamd(b"stream: OK")
        with mock.patch.dict(os.environ, {"CLAMD_HOST": "127.0.0.1", "CLAMD_PORT": str(port)}):
            scan.scan(b"hello" * 50000)
        self.assertEqual(len(seen["data"]), 250000)
        port, _ = fake_clamd(b"stream: Eicar-Test-Signature FOUND")
        with mock.patch.dict(os.environ, {"CLAMD_HOST": "127.0.0.1", "CLAMD_PORT": str(port)}):
            with self.assertRaisesRegex(scan.Infected, "malware"):
                scan.scan(b"x")

    def test_unreachable_scanner_fails_open_or_closed_as_configured(self):
        dead = {"CLAMD_HOST": "127.0.0.1", "CLAMD_PORT": "1"}
        with mock.patch.dict(os.environ, dead):
            scan.scan(b"x")
        with mock.patch.dict(os.environ, {**dead, "CLAMD_FAIL_CLOSED": "true"}):
            with self.assertRaises(scan.Infected):
                scan.scan(b"x")


class UploadIsBlocked(APITestCase):
    def test_document_upload_rejected_when_infected(self):
        self.client.force_authenticate(get_user_model().objects.create_user("sc", password="x"))
        port, _ = fake_clamd(b"stream: Win.Test.EICAR FOUND")
        with mock.patch.dict(os.environ, {"CLAMD_HOST": "127.0.0.1", "CLAMD_PORT": str(port)}):
            r = self.client.post("/api/v1/documents/", {"file": SimpleUploadedFile("a.txt", b"hello", "text/plain")}, format="multipart")
        self.assertEqual(r.status_code, 400)
        self.assertIn("malware", str(r.data))


class DocumentStorageChoice(SimpleTestCase):
    def test_disk_by_default_bucket_when_configured(self):
        from django.core.files.storage import default_storage
        from documents.models import document_storage
        with mock.patch.dict(os.environ, {"CHAT_FILES_BUCKET": ""}):
            self.assertIs(document_storage(), default_storage)
        sentinel = object()
        with mock.patch.dict(os.environ, {"CHAT_FILES_BUCKET": "b"}), mock.patch("django.core.files.storage.storages", {"private": sentinel}):
            self.assertIs(document_storage(), sentinel)
