from rest_framework import serializers
from .models import AttendanceRecord, Result, Subject, TimetableItem


class SubjectSerializer(serializers.ModelSerializer):
    attendance = serializers.SerializerMethodField()

    class Meta:
        model = Subject
        exclude = ("student",)

    def get_attendance(self, obj):
        records = list(obj.attendance_records.all())  # uses the prefetch
        total, attended = len(records), sum(r.attended for r in records)
        return round(attended / total * 100, 2) if total else 0

    def validate_progress(self, value):
        if value > 100:
            raise serializers.ValidationError("Progress must be between 0 and 100.")
        return value


class OwnSubjectMixin:
    """A student may only attach records to their OWN subjects (stops cross-account references)."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request is not None and "subject" in self.fields:
            self.fields["subject"].queryset = Subject.objects.filter(student=request.user)


class AttendanceRecordSerializer(OwnSubjectMixin, serializers.ModelSerializer):
    class Meta:
        model = AttendanceRecord
        exclude = ("student",)


class TimetableSerializer(OwnSubjectMixin, serializers.ModelSerializer):
    class Meta:
        model = TimetableItem
        exclude = ("student",)


class ResultSerializer(OwnSubjectMixin, serializers.ModelSerializer):
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    percentage = serializers.SerializerMethodField()

    class Meta:
        model = Result
        exclude = ("student",)

    def get_percentage(self, o):
        return round(float(o.marks) / float(o.total_marks) * 100, 1) if o.total_marks else 0

    def validate(self, data):
        marks, total = data.get("marks", getattr(self.instance, "marks", 0)), data.get("total_marks", getattr(self.instance, "total_marks", 0))
        if total <= 0 or total > 1000:
            raise serializers.ValidationError({"total_marks": "Enter the maximum marks (1-1000)."})
        if marks < 0 or marks > total:
            raise serializers.ValidationError({"marks": "Marks must be between 0 and the maximum."})
        return data
