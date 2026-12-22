from django.conf import settings
from django.db import models


def document_storage():
    """Local disk by default. When CHAT_FILES_BUCKET is set (S3-compatible storage) documents go to the same private bucket, so they survive deploys."""
    from django.core.files.storage import default_storage, storages

    import os
    return storages["private"] if os.environ.get("CHAT_FILES_BUCKET") else default_storage


class Document(models.Model):
    STATUS_CHOICES = (
        ("UPLOADED", "Uploaded"),
        ("PROCESSING", "Processing"),
        ("COMPLETED", "Completed"),
        ("FAILED", "Failed"),
    )
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="documents")
    file = models.FileField(upload_to="documents/%Y/%m/", storage=document_storage)
    filename = models.CharField(max_length=255)
    content_type = models.CharField(max_length=120)
    size = models.PositiveBigIntegerField()
    subject = models.CharField(max_length=160, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="UPLOADED")
    text_content = models.TextField(blank=True)
    summary = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    error = models.TextField(blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-uploaded_at",)
        indexes = (models.Index(fields=("student", "status")),)
