from django.conf import settings
from django.db import models


class Goal(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="goals")
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=40, default="personal")
    timeframe = models.CharField(max_length=80, blank=True)
    deadline = models.DateField(null=True, blank=True)
    progress = models.PositiveSmallIntegerField(default=0)
    status = models.CharField(max_length=20, default="not_started")
    priority = models.CharField(max_length=10, default="medium")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = (models.Index(fields=("student", "status")),)


class ProductivityTask(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="productivity_tasks")
    title = models.CharField(max_length=200)
    priority = models.CharField(max_length=10, default="medium")
    completed = models.BooleanField(default=False)
    due_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("completed", "due_date", "-created_at")


class RoadmapItem(models.Model):
    STATUS_CHOICES = (("Planned", "Planned"), ("Current", "Current"), ("Completed", "Completed"))
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="roadmap_items")
    title = models.CharField(max_length=200)
    stage = models.PositiveSmallIntegerField(default=1)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Planned")
    dependencies = models.JSONField(default=list, blank=True)
    resources = models.JSONField(default=list, blank=True)
    target_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ("stage", "id")
        constraints = (models.UniqueConstraint(fields=("student", "title"), name="unique_student_roadmap_title"),)
