from django.conf import settings
from django.db import models


class CareerProfile(models.Model):
    student = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="career_profile")
    role = models.CharField(max_length=160, blank=True)
    industry = models.CharField(max_length=160, blank=True)
    readiness = models.PositiveSmallIntegerField(default=0)
    target_date = models.CharField(max_length=40, blank=True)
    career_goal = models.TextField(blank=True)
    match_score = models.PositiveSmallIntegerField(default=0)


class Skill(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="career_skills")
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=80, blank=True)
    level = models.CharField(max_length=40, blank=True)
    progress = models.PositiveSmallIntegerField(default=0)
    target = models.PositiveSmallIntegerField(default=100)
    evidence = models.TextField(blank=True)

    class Meta:
        constraints = (models.UniqueConstraint(fields=("student", "name"), name="unique_student_skill"),)


class Project(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="projects")
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    technologies = models.JSONField(default=list, blank=True)
    role = models.CharField(max_length=120, blank=True)
    status = models.CharField(max_length=40, default="Planned")
    progress = models.PositiveSmallIntegerField(default=0)
    milestones = models.JSONField(default=list, blank=True)
    links = models.JSONField(default=list, blank=True)


class Certification(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="certifications")
    name = models.CharField(max_length=200)
    issuer = models.CharField(max_length=160)
    status = models.CharField(max_length=40, default="Planned")
    progress = models.PositiveSmallIntegerField(default=0)
    date = models.CharField(max_length=40, blank=True)
    credential = models.CharField(max_length=240, blank=True)
    official_url = models.URLField(blank=True)
    skills = models.JSONField(default=list, blank=True)


class ResumeData(models.Model):
    student = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="resume_data")
    summary = models.TextField(blank=True)
    education = models.JSONField(default=list, blank=True)
    achievements = models.JSONField(default=list, blank=True)
    links = models.JSONField(default=list, blank=True)


class InterviewAttempt(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="interview_attempts")
    question_id = models.CharField(max_length=80)
    category = models.CharField(max_length=40)
    difficulty = models.CharField(max_length=20)
    answer = models.TextField()
    score = models.PositiveSmallIntegerField()
    feedback = models.TextField()
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-submitted_at",)
        indexes = (models.Index(fields=("student", "category")),)
