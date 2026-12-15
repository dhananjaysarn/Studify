from pathlib import Path

from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from .models import Document
from .serializers import DocumentSerializer, DocumentUploadSerializer


class DocumentViewSet(viewsets.ModelViewSet):
    permission_classes = (permissions.IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser)

    def get_queryset(self):
        return Document.objects.filter(student=self.request.user)

    def get_serializer_class(self):
        return DocumentUploadSerializer if self.action == "create" else DocumentSerializer

    def perform_create(self, serializer):
        uploaded = serializer.validated_data["file"]
        document = serializer.save(
            student=self.request.user,
            filename=Path(uploaded.name).name,
            content_type=uploaded.content_type,
            size=uploaded.size,
            status="UPLOADED",
        )
        if uploaded.content_type == "text/plain":
            try:
                document.status = "PROCESSING"
                document.save(update_fields=("status",))
                document.file.seek(0)
                document.text_content = document.file.read().decode("utf-8")
                document.status = "COMPLETED"
                document.processed_at = timezone.now()
                document.save(update_fields=("text_content", "status", "processed_at"))
            except UnicodeDecodeError:
                document.status = "FAILED"
                document.error = "Text file is not valid UTF-8."
                document.save(update_fields=("status", "error"))
        else:
            document.status = "FAILED"
            document.error = "PDF extraction is not configured yet; upload was stored but not analyzed."
            document.save(update_fields=("status", "error"))

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        document = Document.objects.get(pk=serializer.instance.pk)
        return Response(DocumentSerializer(document).data, status=status.HTTP_201_CREATED)
