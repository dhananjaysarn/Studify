from django.contrib.auth import get_user_model
from rest_framework import serializers

from career.models import Project

from .models import Hackathon, Milestone, ProjectComment, ProjectFile, ProjectInvite, ProjectMember, TeamTask

User = get_user_model()


def brief(user):
    """Public identity shown to teammates: name and Studify ID only (never the email)."""
    if user is None:
        return None
    profile = getattr(user, "profile", None)
    return {
        "id": user.id,
        "name": user.get_full_name() or user.first_name or user.username.split("@")[0],
        "personal_id": getattr(profile, "personal_id", "") if profile else "",
    }


def team_user_ids(project):
    return {project.student_id, *project.members.values_list("user_id", flat=True)}


class ProjectAccessMixin:
    """The `project` field only accepts projects the signed-in student owns or belongs to."""

    def validate_project(self, project):
        user = self.context["request"].user
        if project.student_id != user.id and not project.members.filter(user=user).exists():
            raise serializers.ValidationError("Project not found.")
        return project


class TeamProjectSerializer(serializers.ModelSerializer):
    owner = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    member_count = serializers.SerializerMethodField()
    task_total = serializers.SerializerMethodField()
    task_done = serializers.SerializerMethodField()
    milestone_total = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = ("id", "name", "description", "status", "technologies", "owner", "role", "member_count", "task_total", "task_done", "milestone_total", "progress")
        read_only_fields = fields

    def get_owner(self, obj):
        return brief(obj.student)

    def get_role(self, obj):
        return "owner" if obj.student_id == self.context["request"].user.id else "member"

    def get_member_count(self, obj):
        return len(obj.members.all()) + 1

    def get_task_total(self, obj):
        return len(obj.team_tasks.all())

    def get_task_done(self, obj):
        return sum(t.status == "done" for t in obj.team_tasks.all())

    def get_milestone_total(self, obj):
        return len(obj.team_milestones.all())

    def get_progress(self, obj):
        total = self.get_task_total(obj)
        return round(100 * self.get_task_done(obj) / total) if total else obj.progress


class MilestoneSerializer(ProjectAccessMixin, serializers.ModelSerializer):
    task_total = serializers.SerializerMethodField()
    task_done = serializers.SerializerMethodField()

    class Meta:
        model = Milestone
        fields = ("id", "project", "title", "description", "due_date", "status", "position", "task_total", "task_done")
        read_only_fields = ("id", "task_total", "task_done")

    def get_task_total(self, obj):
        return len(obj.tasks.all())

    def get_task_done(self, obj):
        return sum(t.status == "done" for t in obj.tasks.all())

    def validate_title(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Enter a title.")
        return value


class TeamTaskSerializer(ProjectAccessMixin, serializers.ModelSerializer):
    assignee_detail = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = TeamTask
        fields = ("id", "project", "milestone", "title", "description", "assignee", "assignee_detail", "status", "due_date", "created_by_name", "created_at")
        read_only_fields = ("id", "assignee_detail", "created_by_name", "created_at")

    def get_assignee_detail(self, obj):
        return brief(obj.assignee)

    def get_created_by_name(self, obj):
        return (brief(obj.created_by) or {}).get("name", "")

    def validate_title(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Enter a title.")
        return value

    def validate(self, attrs):
        project = attrs.get("project") or (self.instance.project if self.instance else None)
        assignee = attrs.get("assignee")
        if assignee is not None and project is not None and assignee.id not in team_user_ids(project):
            raise serializers.ValidationError({"assignee": "You can only assign tasks to people on this project."})
        milestone = attrs.get("milestone")
        if milestone is not None and project is not None and milestone.project_id != project.id:
            raise serializers.ValidationError({"milestone": "That milestone belongs to a different project."})
        return attrs


class CommentSerializer(ProjectAccessMixin, serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = ProjectComment
        fields = ("id", "project", "text", "author", "can_delete", "created_at")
        read_only_fields = ("id", "author", "can_delete", "created_at")

    def get_author(self, obj):
        return brief(obj.author)

    def get_can_delete(self, obj):
        user = self.context["request"].user
        return obj.author_id == user.id or obj.project.student_id == user.id

    def validate_text(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Write a message first.")
        return value


class InviteSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    invited_by_detail = serializers.SerializerMethodField()
    invited_user_detail = serializers.SerializerMethodField()

    class Meta:
        model = ProjectInvite
        fields = ("id", "project", "project_name", "status", "invited_by_detail", "invited_user_detail", "created_at")
        read_only_fields = fields

    def get_invited_by_detail(self, obj):
        return brief(obj.invited_by)

    def get_invited_user_detail(self, obj):
        return brief(obj.invited_user)


class ProjectFileSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = ProjectFile
        fields = ("id", "project", "name", "content_type", "size", "uploaded_by_name", "can_delete", "created_at")
        read_only_fields = fields

    def get_uploaded_by_name(self, obj):
        return (brief(obj.uploaded_by) or {}).get("name", "")

    def get_can_delete(self, obj):
        user = self.context["request"].user
        return obj.uploaded_by_id == user.id or obj.project.student_id == user.id


class HackathonSerializer(ProjectAccessMixin, serializers.ModelSerializer):
    class Meta:
        model = Hackathon
        fields = ("id", "project", "name", "organizer", "url", "starts_on", "deadline", "status", "notes", "created_at")
        read_only_fields = ("id", "created_at")

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Enter the hackathon name.")
        return value

    def validate_url(self, value):
        if value and not value.lower().startswith(("http://", "https://")):
            raise serializers.ValidationError("The link must start with http:// or https://")
        return value

    def validate(self, attrs):
        start, end = attrs.get("starts_on"), attrs.get("deadline")
        if start and end and end < start:
            raise serializers.ValidationError({"deadline": "The deadline cannot be before the start date."})
        return attrs
