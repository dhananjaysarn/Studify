from django.conf import settings
from django.db import models


class Assignment(models.Model):
    STATUS_CHOICES = (("not_started", "Not started"), ("in_progress", "In progress"), ("completed", "Completed"))
    PRIORITY_CHOICES = (("high", "High"), ("medium", "Medium"), ("low", "Low"))
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assignments")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    subject = models.CharField(max_length=160, blank=True)
    subject_id = models.CharField(max_length=80, blank=True)
    deadline = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="not_started")
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default="medium")
    progress = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("deadline", "-created_at")
        indexes = (models.Index(fields=("student", "status")), models.Index(fields=("student", "deadline")))


class AssignmentSubmission(models.Model):
    STATUS_CHOICES = (("draft", "Draft"), ("submitted", "Submitted"))
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name="submissions")
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="assignment_submissions")
    answer = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")
    submitted_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = (models.UniqueConstraint(fields=("assignment", "student"), name="unique_assignment_submission"),)
