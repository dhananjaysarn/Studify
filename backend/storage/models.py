from django.conf import settings
from django.db import models


class DocIndex(models.Model):
    """PostgreSQL (primary) record of every document kept in the secondary store. It is the source of truth for
    WHO owns a document, WHERE it lives and its checksum. `check_storage` compares it with MongoDB."""

    class Where(models.TextChoices):
        MONGO = "mongo", "MongoDB"
        PG = "pg", "PostgreSQL fallback"

    doc_id = models.CharField(max_length=40, unique=True)
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.CASCADE, related_name="doc_index")
    collection = models.CharField(max_length=40, db_index=True)
    storage = models.CharField(max_length=8, choices=Where.choices)
    checksum = models.CharField(max_length=64)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["owner", "collection", "-created_at"])]


class PgDocument(models.Model):
    """Fallback home for documents while MongoDB is unreachable (or not configured). `sync_storage` moves them later."""

    doc_id = models.CharField(max_length=40, unique=True)
    owner_id = models.IntegerField(default=0, db_index=True)  # 0 = shared (e.g. cache)
    collection = models.CharField(max_length=40)
    key = models.CharField(max_length=80, blank=True, db_index=True)
    data = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [models.Index(fields=["owner_id", "collection", "-created_at"])]
