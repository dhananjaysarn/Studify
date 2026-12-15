from rest_framework import serializers

from .models import Exam, ExamAttempt


class ExamSerializer(serializers.ModelSerializer):
    latest_attempt = serializers.SerializerMethodField()

    class Meta:
        model = Exam
        exclude = ("student",)

    def validate_progress(self, value):
        if not 0 <= value <= 100:
            raise serializers.ValidationError("Progress must be between 0 and 100.")
        return value

    def get_latest_attempt(self, obj):
        attempt = obj.attempts.first()
        if not attempt:
            return None
        return {
            "id": attempt.id,
            "score": attempt.score,
            "total": attempt.total,
            "percentage": attempt.percentage,
            "submitted_at": attempt.submitted_at,
        }


class ExamAttemptSerializer(serializers.ModelSerializer):
    percentage = serializers.ReadOnlyField()

    class Meta:
        model = ExamAttempt
        fields = ("id", "exam", "score", "total", "percentage", "answers", "submitted_at")
        read_only_fields = ("id", "exam", "percentage", "submitted_at")

    def validate(self, attrs):
        if attrs["total"] <= 0:
            raise serializers.ValidationError({"total": "Total marks must be greater than zero."})
        if attrs["score"] < 0 or attrs["score"] > attrs["total"]:
            raise serializers.ValidationError({"score": "Score must be between zero and total marks."})
        return attrs
