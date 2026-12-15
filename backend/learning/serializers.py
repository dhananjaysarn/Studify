from rest_framework import serializers
from .models import Note, PaperAttemptRecord, PracticalSubmissionRecord, SavedPaper, StudyMaterial


class NoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Note
        exclude = ("student",)


class StudyMaterialSerializer(serializers.ModelSerializer):
    type = serializers.CharField(source="material_type", required=False)

    class Meta:
        model = StudyMaterial
        exclude = ("student",)


class PaperAttemptRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaperAttemptRecord
        exclude = ("student",)
        read_only_fields = ("submitted_at",)


class SavedPaperSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedPaper
        exclude = ("student",)
        read_only_fields = ("saved_at",)


class PracticalSubmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PracticalSubmissionRecord
        exclude = ("student",)
