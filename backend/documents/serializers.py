from rest_framework import serializers

from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        exclude = ("student",)
        read_only_fields = (
            "file",  # only the validated upload sets it; PATCH/PUT must not swap it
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
        # The browser's content type is only a claim: check the first bytes really match it.
        head = value.read(2048)
        value.seek(0)
        if value.content_type == "application/pdf" and not head.startswith(b"%PDF-"):
            raise serializers.ValidationError("This file is not a real PDF.")
        if value.content_type == "text/plain" and b"\x00" in head:
            raise serializers.ValidationError("This file is not a plain text file.")
        from config.scan import Infected, scan

        try:
            scan(value.read())
        except Infected as exc:
            raise serializers.ValidationError(str(exc)) from exc
        finally:
            value.seek(0)
        return value
