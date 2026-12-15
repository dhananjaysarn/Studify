from django.conf import settings
from django.db import models


class Opportunity(models.Model):
    TYPE_CHOICES = (("Internship", "Internship"), ("Scholarship", "Scholarship"), ("Job", "Job"), ("Hackathon", "Hackathon"), ("Competition", "Competition"), ("Course", "Course"), ("Certification", "Certification"), ("Resource", "Resource"))
    title = models.CharField(max_length=240)
    organization = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    opportunity_type = models.CharField(max_length=30, choices=TYPE_CHOICES)
    category = models.CharField(max_length=80, blank=True)
    location = models.CharField(max_length=160, blank=True)
    mode = models.CharField(max_length=20, blank=True)
    deadline = models.DateField(null=True, blank=True)
    eligibility = models.TextField(blank=True)
    requirements = models.JSONField(default=list, blank=True)
    skills = models.JSONField(default=list, blank=True)
    official_url = models.URLField(blank=True)
    source = models.CharField(max_length=160, blank=True)
    # Date a human last checked the official page. NULL means "not verified yet": never shown as verified.
    last_verified = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class OpportunityApplication(models.Model):
    STATUS_CHOICES = (("New", "New"), ("Saved", "Saved"), ("Interested", "Interested"), ("Applied", "Applied"), ("Interview", "Interview"), ("Selected", "Selected"), ("Rejected", "Rejected"), ("Expired", "Expired"))
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="opportunity_applications")
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="applications")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="New")
    next_action = models.CharField(max_length=240, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = (models.UniqueConstraint(fields=("student", "opportunity"), name="unique_student_opportunity"),)
