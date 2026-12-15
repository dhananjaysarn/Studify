from django.conf import settings
from django.db import models


class Note(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notes")
    title = models.CharField(max_length=200)
    content = models.TextField()
    subject = models.CharField(max_length=160, blank=True)
    tags = models.JSONField(default=list, blank=True)
    favorite = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-updated_at",)
        indexes = (models.Index(fields=("student", "favorite")),)


class StudyMaterial(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="study_materials")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    subject = models.CharField(max_length=160, blank=True)
    material_type = models.CharField(max_length=40, default="Notes")
    source = models.CharField(max_length=200, blank=True)
    url = models.URLField(blank=True)
    tags = models.JSONField(default=list, blank=True)
    favorite = models.BooleanField(default=False)
    saved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class PaperAttemptRecord(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="paper_attempt_records")
    paper_id = models.CharField(max_length=120)
    payload = models.JSONField(default=dict)
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-submitted_at",)
        indexes = (models.Index(fields=("student", "paper_id")),)


class SavedPaper(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_papers")
    paper_id = models.CharField(max_length=120)
    saved_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-saved_at",)
        constraints = (
            models.UniqueConstraint(fields=("student", "paper_id"), name="unique_saved_paper"),
        )


class PracticalSubmissionRecord(models.Model):
    STATUS_CHOICES = (("not_started", "Not started"), ("draft", "Draft"), ("passed", "Passed"), ("failed", "Failed"))
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="practical_submissions")
    practical_id = models.CharField(max_length=120)
    code = models.TextField(blank=True)
    output = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="not_started")
    last_tested_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-updated_at",)
        constraints = (
            models.UniqueConstraint(fields=("student", "practical_id"), name="unique_practical_submission"),
        )


class PaperItem(models.Model):
    """Shared library of past papers / model answers / syllabus PDFs.
    Anyone signed in can contribute (must confirm rights + name the source); a moderator approves before others see it."""

    class Kind(models.TextChoices):
        QUESTION_PAPER = "question_paper", "Question paper"
        MODEL_ANSWER = "model_answer", "Model answer"
        SYLLABUS = "syllabus", "Syllabus"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending review"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="paper_items")
    title = models.CharField(max_length=200)
    board = models.CharField(max_length=80, blank=True)
    subject = models.CharField(max_length=160)
    semester = models.CharField(max_length=20, blank=True)
    year = models.PositiveSmallIntegerField(null=True, blank=True)
    kind = models.CharField(max_length=20, choices=Kind.choices, default=Kind.QUESTION_PAPER)
    file = models.FileField(upload_to="papers/%Y/%m/", blank=True)
    url = models.URLField(max_length=500, blank=True)
    source = models.CharField(max_length=200)
    rights_confirmed = models.BooleanField(default=False)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-year", "-created_at")
        indexes = [models.Index(fields=["status", "subject", "year"])]
