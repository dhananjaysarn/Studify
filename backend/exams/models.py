from django.conf import settings
from django.db import models


class Exam(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="exams")
    subject = models.CharField(max_length=160)
    subject_id = models.CharField(max_length=80, blank=True)
    date = models.DateField(null=True, blank=True)
    time = models.TimeField(null=True, blank=True)
    exam_type = models.CharField(max_length=80, blank=True)
    progress = models.PositiveSmallIntegerField(default=0)
    syllabus = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("date", "time", "-created_at")
        indexes = (models.Index(fields=("student", "date")),)


class ExamAttempt(models.Model):
    exam = models.ForeignKey(Exam, on_delete=models.CASCADE, related_name="attempts")
    score = models.DecimalField(max_digits=6, decimal_places=2)
    total = models.DecimalField(max_digits=6, decimal_places=2)
    submitted_at = models.DateTimeField(auto_now_add=True)
    answers = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ("-submitted_at",)

    @property
    def percentage(self):
        return round(float(self.score) / float(self.total) * 100, 2) if self.total else 0
