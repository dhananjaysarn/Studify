from django.conf import settings
from django.db import models
from django.db.models import Q

from career.models import Project


class ProjectMember(models.Model):
    """A teammate on someone else's project. The project owner is `Project.student` and is not stored here."""

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="members")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="project_memberships")
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = (models.UniqueConstraint(fields=("project", "user"), name="unique_project_member"),)
        ordering = ("joined_at",)


class ProjectInvite(models.Model):
    STATUS = (("pending", "Pending"), ("accepted", "Accepted"), ("declined", "Declined"))
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="invites")
    invited_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="project_invites")
    invited_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_project_invites")
    status = models.CharField(max_length=10, choices=STATUS, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = (
            models.UniqueConstraint(fields=("project", "invited_user"), condition=Q(status="pending"), name="unique_pending_invite"),
        )


class Milestone(models.Model):
    STATUS = (("Planned", "Planned"), ("In progress", "In progress"), ("Done", "Done"))
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="team_milestones")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    due_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS, default="Planned")
    position = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("position", "due_date", "id")


class TeamTask(models.Model):
    STATUS = (("todo", "To do"), ("doing", "In progress"), ("done", "Done"))
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="team_tasks")
    milestone = models.ForeignKey(Milestone, null=True, blank=True, on_delete=models.SET_NULL, related_name="tasks")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    assignee = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="assigned_team_tasks")
    status = models.CharField(max_length=10, choices=STATUS, default="todo")
    due_date = models.DateField(null=True, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="created_team_tasks")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("status", "due_date", "id")


class ProjectComment(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="project_comments")
    text = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)


class ProjectPlan(models.Model):
    """One shared startup/project plan per project (problem, audience, solution, business model, MVP, pitch...)."""

    KEYS = ("problem", "audience", "solution", "business_model", "mvp", "pitch", "next_30_days")
    project = models.OneToOneField(Project, on_delete=models.CASCADE, related_name="plan")
    data = models.JSONField(default=dict, blank=True)
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    updated_at = models.DateTimeField(auto_now=True)


class ProjectFile(models.Model):
    """A small file shared with the team. Stored in the database so it survives free-hosting redeploys (max 2 MB)."""

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="files")
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    name = models.CharField(max_length=200)
    content_type = models.CharField(max_length=100, blank=True)
    size = models.PositiveIntegerField(default=0)
    data = models.BinaryField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)


class Hackathon(models.Model):
    STATUS = (("Planning", "Planning"), ("Registered", "Registered"), ("Submitted", "Submitted"), ("Completed", "Completed"), ("Skipped", "Skipped"))
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="hackathons")
    name = models.CharField(max_length=200)
    organizer = models.CharField(max_length=200, blank=True)
    url = models.URLField(blank=True)
    starts_on = models.DateField(null=True, blank=True)
    deadline = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=12, choices=STATUS, default="Planning")
    notes = models.TextField(blank=True, max_length=2000)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("deadline", "id")
