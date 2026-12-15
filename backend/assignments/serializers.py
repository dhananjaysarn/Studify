from rest_framework import serializers
from .models import Assignment, AssignmentSubmission


class AssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assignment
        exclude = ("student",)
        read_only_fields = ("created_at", "updated_at")

    def validate_progress(self, value):
        if value > 100:
            raise serializers.ValidationError("Progress must be between 0 and 100.")
        return value


class AssignmentSubmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssignmentSubmission
        exclude = ("student",)
        read_only_fields = ("assignment", "submitted_at", "updated_at")
