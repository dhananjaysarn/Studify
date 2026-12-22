import json
import re

from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Role
from accounts.permissions import HasRole

from . import docstore

KINDS = ("notes", "quiz", "flashcards", "plan", "answer", "library", "other")
MAX_CONTENT = 60_000


class ActivityView(APIView):
    """What the student actually does (searches, quizzes, exams). The AI reads this to adapt to them."""

    def get(self, request):
        try:
            limit = max(1, min(int(request.query_params.get("limit", 30) or 30), 100))
        except ValueError:
            limit = 30
        rows = docstore.find(request.user.id, "activity", limit=limit)
        return Response({"results": [{"type": r["data"].get("type"), "detail": r["data"].get("detail"), "at": r["created_at"]} for r in rows]})

    def post(self, request):
        t, detail = str(request.data.get("type", "")), str(request.data.get("detail", ""))[:200]
        if not re.fullmatch(r"[a-z_]{2,30}", t):
            return Response({"message": "Invalid event type."}, status=status.HTTP_400_BAD_REQUEST)
        docstore.put(request.user.id, "activity", {"type": t, "detail": detail})
        docstore.trim(request.user.id, "activity", keep=200)
        return Response({"ok": True}, status=status.HTTP_201_CREATED)


class SavedSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=160)
    subject = serializers.CharField(max_length=80, allow_blank=True, required=False, default="")
    kind = serializers.ChoiceField(choices=KINDS, default="other")
    source_url = serializers.URLField(max_length=500, allow_blank=True, required=False, default="")
    content = serializers.JSONField()

    def validate_content(self, v):
        if len(json.dumps(v)) > MAX_CONTENT:
            raise serializers.ValidationError("That is too large to save (max about 60 KB).")
        return v

    def validate_source_url(self, v):
        if v and not v.lower().startswith("https://"):
            raise serializers.ValidationError("Only https links are allowed.")
        return v


def present(r):
    d = r["data"]
    return {"id": r["id"], "title": d.get("title"), "subject": d.get("subject", ""), "kind": d.get("kind"), "source_url": d.get("source_url", ""), "content": d.get("content"), "saved_at": r["created_at"]}


class SavedMaterialView(APIView):
    """The student's own saved study material (AI notes, quizzes, flashcards, library readings)."""

    def get(self, request):
        rows = docstore.find(request.user.id, "saved_ai", limit=200)
        subj, kind, q = (request.query_params.get(k, "").strip().lower() for k in ("subject", "kind", "q"))
        out = [present(r) for r in rows]
        if subj: out = [r for r in out if subj in (r["subject"] or "").lower()]
        if kind: out = [r for r in out if r["kind"] == kind]
        if q: out = [r for r in out if q in (r["title"] or "").lower() or q in json.dumps(r["content"]).lower()]
        return Response({"results": out})

    def post(self, request):
        s = SavedSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        doc_id = docstore.put(request.user.id, "saved_ai", dict(s.validated_data))
        docstore.trim(request.user.id, "saved_ai", keep=300)
        return Response({"id": doc_id}, status=status.HTTP_201_CREATED)


class SavedMaterialDetailView(APIView):
    def get(self, request, doc_id):
        r = docstore.get(request.user.id, "saved_ai", doc_id)
        return Response(present(r)) if r else Response({"message": "Not found."}, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, doc_id):
        ok = docstore.delete(request.user.id, "saved_ai", doc_id)
        return Response(status=status.HTTP_204_NO_CONTENT) if ok else Response({"message": "Not found."}, status=status.HTTP_404_NOT_FOUND)


class StorageHealthView(APIView):
    """Staff only (needs two-step verification): both databases' health and the cross-check result."""
    permission_classes = (HasRole.of(Role.ADMIN, Role.SUPER_ADMIN),)

    def get(self, request):
        return Response({"health": docstore.health(), "crosscheck": docstore.check_storage(repair=False)})


# ---------------------------------------------------------------- Files (profile uploads, attendance sheets, certificates...)
import base64  # noqa: E402

from django.http import HttpResponse  # noqa: E402

MAX_FILE_BYTES = 5 * 1024 * 1024
FILE_TYPES = {
    "pdf": "application/pdf", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp",
    "gif": "image/gif", "csv": "text/csv", "txt": "text/plain", "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "xls": "application/vnd.ms-excel", "doc": "application/msword", "ppt": "application/vnd.ms-powerpoint",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation", "zip": "application/zip",
}
CATEGORY = re.compile(r"^[a-z][a-z0-9_-]{1,29}$")


def safe_name(name: str) -> str:
    return re.sub(r"[^\w.\- ]", "_", name or "file")[:120] or "file"


def read_upload(file):
    """Validate an uploaded file and return (name, mime, bytes). Raises ValueError with a student-friendly message."""
    if file is None:
        raise ValueError("Choose a file first.")
    if file.size > MAX_FILE_BYTES:
        raise ValueError("That file is over 5 MB. Please upload a smaller one.")
    name = safe_name(file.name)
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    if ext not in FILE_TYPES:
        raise ValueError("Allowed files: PDF, images, CSV, Excel, Word, PowerPoint, text, ZIP.")
    return name, FILE_TYPES[ext], file.read()


def file_meta(r):
    d = r["data"]
    return {"id": r["id"], "name": d.get("name"), "category": d.get("category"), "ref": d.get("ref", ""), "size": d.get("size", 0),
            "content_type": d.get("content_type"), "uploaded_at": r["created_at"]}


def file_response(d):
    resp = HttpResponse(base64.b64decode(d["b64"]), content_type=d.get("content_type") or "application/octet-stream")
    resp["Content-Disposition"] = f'attachment; filename="{safe_name(d.get("name"))}"'
    resp["X-Content-Type-Options"] = "nosniff"
    return resp


class FilesView(APIView):
    """The signed-in student's own files, kept in MongoDB (PostgreSQL/SQLite fallback). Filter with ?category=."""

    def get(self, request):
        cat = request.query_params.get("category", "")
        rows = docstore.find(request.user.id, "files", limit=300)
        return Response({"results": [file_meta(r) for r in rows if not cat or r["data"].get("category") == cat]})

    def post(self, request):
        category = str(request.data.get("category", "other"))
        if not CATEGORY.match(category):
            return Response({"message": "Invalid category."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            name, mime, raw = read_upload(request.FILES.get("file"))
        except ValueError as exc:
            return Response({"message": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        doc_id = docstore.put(request.user.id, "files", {
            "name": name, "category": category, "ref": str(request.data.get("ref", ""))[:80], "size": len(raw),
            "content_type": mime, "b64": base64.b64encode(raw).decode(),
        })
        r = docstore.get_one(request.user.id, "files", doc_id)
        return Response(file_meta(r), status=status.HTTP_201_CREATED)


class FileDetailView(APIView):
    def get(self, request, doc_id):
        r = docstore.get_one(request.user.id, "files", doc_id)
        return file_response(r["data"]) if r else Response({"message": "Not found."}, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, doc_id):
        docstore.delete(request.user.id, "files", doc_id)
        return Response(status=status.HTTP_204_NO_CONTENT)
