from rest_framework import serializers

from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        exclude = ("student",)
        read_only_fields = (
            "filename", "content_type", "size", "status", "text_content",
            "summary", "metadata", "error", "uploaded_at", "processed_at",
        )


class DocumentUploadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ("file", "subject")

    def validate_file(self, value):
        allowed = {"text/plain", "application/pdf"}
        if value.content_type not in allowed:
            raise serializers.ValidationError("Only TXT and PDF uploads are supported.")
        if value.size > 10 * 1024 * 1024:
            raise serializers.ValidationError("File must be 10 MB or smaller.")
        return value
