from django.conf import settings
from django.db import models


class AttendanceSubject(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="attendance_subjects")
    name = models.CharField(max_length=80)
    attended = models.PositiveIntegerField(default=0)
    total = models.PositiveIntegerField(default=0)
    target_percent = models.PositiveSmallIntegerField(default=75)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("name",)
        constraints = [
            models.UniqueConstraint(fields=["owner", "name"], name="one_subject_name_per_student"),
            models.CheckConstraint(condition=models.Q(attended__lte=models.F("total")), name="attended_not_above_total"),
        ]


class LearnerProfile(models.Model):
    """The student's own learner details, schedule and public links, so they follow them to any device.
    Images/files are NOT stored here."""

    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="learner_profile")
    data = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)
