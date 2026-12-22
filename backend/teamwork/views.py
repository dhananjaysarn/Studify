from django.contrib.auth import get_user_model
from django.db.models import Q
from django.http import HttpResponse
from rest_framework.parsers import FormParser, MultiPartParser

from config.parsers import ObjectJSONParser
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.response import Response

from career.models import Project
from notifications.models import Notification

from rest_framework.views import APIView

from .models import Hackathon, Milestone, ProjectComment, ProjectFile, ProjectInvite, ProjectMember, ProjectPlan, TeamTask
from .serializers import (
    CommentSerializer,
    HackathonSerializer,
    InviteSerializer,
    ProjectFileSerializer,
    MilestoneSerializer,
    TeamProjectSerializer,
    TeamTaskSerializer,
    brief,
    team_user_ids,
)

User = get_user_model()


def accessible_projects(user):
    return Project.objects.filter(Q(student=user) | Q(members__user=user)).distinct()


def get_project(user, project_id):
    try:
        return accessible_projects(user).get(pk=int(project_id))
    except (TypeError, ValueError, Project.DoesNotExist):
        raise NotFound("Project not found.")


def require_owner(user, project):
    if project.student_id != user.id:
        raise PermissionDenied("Only the project owner can do that.")


def notify(user, title, message):
    Notification.objects.create(student=user, notification_type="team", title=title, message=message, link="/build")


def display_name(user):
    return brief(user)["name"]


class ScopedViewSet(viewsets.ModelViewSet):
    """Everything is limited to projects the signed-in student owns or is a member of."""

    permission_classes = (permissions.IsAuthenticated,)
    project_field = "project"

    def get_queryset(self):
        qs = self.queryset.filter(**{f"{self.project_field}__in": accessible_projects(self.request.user)})
        project_id = self.request.query_params.get("project")
        if project_id:
            qs = qs.filter(**{f"{self.project_field}_id": project_id})
        return qs


class TeamProjectViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = TeamProjectSerializer

    def get_queryset(self):
        return accessible_projects(self.request.user).select_related("student__profile").prefetch_related("members", "team_tasks", "team_milestones").order_by("-id")


class MilestoneViewSet(ScopedViewSet):
    serializer_class = MilestoneSerializer
    queryset = Milestone.objects.prefetch_related("tasks")

    def perform_create(self, serializer):
        project = get_project(self.request.user, self.request.data.get("project"))
        require_owner(self.request.user, project)
        serializer.save(project=project)

    def perform_update(self, serializer):
        require_owner(self.request.user, serializer.instance.project)
        serializer.save(project=serializer.instance.project)

    def perform_destroy(self, instance):
        require_owner(self.request.user, instance.project)
        instance.delete()


class TeamTaskViewSet(ScopedViewSet):
    serializer_class = TeamTaskSerializer
    queryset = TeamTask.objects.select_related("assignee__profile", "created_by__profile").all()

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.query_params.get("assignee") == "me":
            qs = qs.filter(assignee=self.request.user)
        return qs

    def perform_create(self, serializer):
        project = get_project(self.request.user, self.request.data.get("project"))
        serializer.context["project"] = project
        task = serializer.save(project=project, created_by=self.request.user)
        self._tell_assignee(task, old_assignee_id=None)

    def perform_update(self, serializer):
        old = serializer.instance.assignee_id
        task = serializer.save(project=serializer.instance.project)
        self._tell_assignee(task, old_assignee_id=old)

    def perform_destroy(self, instance):
        if instance.project.student_id != self.request.user.id and instance.created_by_id != self.request.user.id:
            raise PermissionDenied("Only the project owner or the task creator can delete a task.")
        instance.delete()

    def _tell_assignee(self, task, old_assignee_id):
        if task.assignee_id and task.assignee_id != old_assignee_id and task.assignee_id != self.request.user.id:
            notify(task.assignee, "New task assigned", f"{display_name(self.request.user)} assigned you \"{task.title}\" in {task.project.name}.")


class CommentViewSet(ScopedViewSet):
    serializer_class = CommentSerializer
    queryset = ProjectComment.objects.select_related("author__profile", "project").all()
    http_method_names = ("get", "post", "delete", "head", "options")

    def perform_create(self, serializer):
        project = get_project(self.request.user, self.request.data.get("project"))
        serializer.save(project=project, author=self.request.user)

    def perform_destroy(self, instance):
        if instance.author_id != self.request.user.id and instance.project.student_id != self.request.user.id:
            raise PermissionDenied("You can only delete your own messages.")
        instance.delete()


class MemberViewSet(mixins.ListModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    permission_classes = (permissions.IsAuthenticated,)
    queryset = ProjectMember.objects.select_related("user", "project").all()

    def get_queryset(self):
        return self.queryset.filter(project__in=accessible_projects(self.request.user))

    def list(self, request, *args, **kwargs):
        project = get_project(request.user, request.query_params.get("project"))
        rows = [{"id": 0, "role": "owner", "user": brief(project.student)}]
        rows += [{"id": m.id, "role": "member", "user": brief(m.user)} for m in project.members.select_related("user")]
        return Response(rows)

    def perform_destroy(self, instance):
        is_owner = instance.project.student_id == self.request.user.id
        if not is_owner and instance.user_id != self.request.user.id:
            raise PermissionDenied("Only the owner can remove someone. You can leave a project yourself.")
        TeamTask.objects.filter(project=instance.project, assignee=instance.user).update(assignee=None)
        instance.delete()


class InviteViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = InviteSerializer
    queryset = ProjectInvite.objects.select_related("project", "invited_by__profile", "invited_user__profile").all()

    def get_queryset(self):
        user = self.request.user
        project_id = self.request.query_params.get("project")
        if project_id:  # the owner sees who has been invited
            return self.queryset.filter(project_id=project_id, project__student=user, status="pending")
        return self.queryset.filter(invited_user=user, status="pending")  # my invitations

    def create(self, request, *args, **kwargs):
        project = get_project(request.user, request.data.get("project"))
        require_owner(request.user, project)
        identifier = str(request.data.get("identifier", "")).strip()
        if not identifier:
            raise ValidationError({"identifier": "Enter an email or a Studify ID (STU-...)."})
        lookup = Q(profile__personal_id__iexact=identifier) | Q(email__iexact=identifier) | Q(username__iexact=identifier)
        target = User.objects.filter(lookup).first()
        if target is None:
            raise ValidationError({"identifier": "No Studify account found for that email or ID."})
        if target.id in team_user_ids(project):
            raise ValidationError({"identifier": "That person is already on this project."})
        if ProjectInvite.objects.filter(project=project, invited_user=target, status="pending").exists():
            raise ValidationError({"identifier": "An invitation is already waiting for that person."})
        invite = ProjectInvite.objects.create(project=project, invited_user=target, invited_by=request.user)
        notify(target, "Project invitation", f"{display_name(request.user)} invited you to join \"{project.name}\".")
        return Response(InviteSerializer(invite).data, status=status.HTTP_201_CREATED)

    def perform_destroy(self, instance):
        require_owner(self.request.user, instance.project)
        instance.delete()

    def _answer(self, request, pk, accept):
        invite = ProjectInvite.objects.filter(pk=pk, invited_user=request.user, status="pending").select_related("project").first()
        if invite is None:
            raise NotFound("Invitation not found.")
        invite.status = "accepted" if accept else "declined"
        invite.save(update_fields=["status"])
        if accept:
            ProjectMember.objects.get_or_create(project=invite.project, user=request.user)
            notify(invite.project.student, "Invitation accepted", f"{display_name(request.user)} joined \"{invite.project.name}\".")
        return Response({"status": invite.status})

    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        return self._answer(request, pk, True)

    @action(detail=True, methods=["post"])
    def decline(self, request, pk=None):
        return self._answer(request, pk, False)


class PlanView(APIView):
    """GET /teamwork/plan/?project=ID and PUT {project, data}. Everyone on the project can read and edit the plan."""

    permission_classes = (permissions.IsAuthenticated,)

    @staticmethod
    def _payload(project, plan):
        return {"project": project.id, "data": plan.data if plan else {}, "updated_at": plan.updated_at if plan else None, "keys": list(ProjectPlan.KEYS)}

    def get(self, request):
        project = get_project(request.user, request.query_params.get("project"))
        return Response(self._payload(project, ProjectPlan.objects.filter(project=project).first()))

    def put(self, request):
        project = get_project(request.user, request.data.get("project"))
        incoming = request.data.get("data")
        if not isinstance(incoming, dict):
            raise ValidationError({"data": ["Send the plan as an object."]})
        clean = {}
        for key in ProjectPlan.KEYS:
            if key in incoming:
                value = str(incoming[key] or "").strip()
                if len(value) > 2000:
                    raise ValidationError({key: ["Keep this section under 2000 characters."]})
                clean[key] = value
        plan, _ = ProjectPlan.objects.get_or_create(project=project)
        plan.data = {**plan.data, **clean}
        plan.updated_by = request.user
        plan.save()
        return Response(self._payload(project, plan))


MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_FILES_PER_PROJECT = 30
ALLOWED_EXTENSIONS = {"pdf", "png", "jpg", "jpeg", "gif", "webp", "txt", "md", "csv", "doc", "docx", "ppt", "pptx", "xls", "xlsx"}


class ProjectFileViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    """Small shared files (max 2 MB). Everyone on the project can upload and download; delete = uploader or owner."""

    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = ProjectFileSerializer
    parser_classes = (MultiPartParser, FormParser, ObjectJSONParser)
    queryset = ProjectFile.objects.select_related("uploaded_by__profile", "project").defer("data")

    def get_queryset(self):
        qs = self.queryset.filter(project__in=accessible_projects(self.request.user))
        project_id = self.request.query_params.get("project")
        return qs.filter(project_id=project_id) if project_id else qs

    def create(self, request, *args, **kwargs):
        import os

        project = get_project(request.user, request.data.get("project"))
        upload = request.FILES.get("file")
        if upload is None:
            raise ValidationError({"file": ["Choose a file to upload."]})
        if upload.size > MAX_FILE_BYTES:
            raise ValidationError({"file": ["Files can be at most 2 MB."]})
        name = os.path.basename(upload.name).replace("\\", "_").strip()[:200] or "file"
        if name.rsplit(".", 1)[-1].lower() not in ALLOWED_EXTENSIONS or "." not in name:
            raise ValidationError({"file": ["That file type is not allowed. Use PDF, images, Office files, text or CSV."]})
        if project.files.count() >= MAX_FILES_PER_PROJECT:
            raise ValidationError({"file": [f"A project can hold {MAX_FILES_PER_PROJECT} files. Delete one first."]})
        data = upload.read()
        from config.scan import Infected, scan

        try:
            scan(data)
        except Infected as exc:
            raise ValidationError({"file": [str(exc)]})
        row = ProjectFile.objects.create(project=project, uploaded_by=request.user, name=name, content_type=(upload.content_type or "")[:100], size=upload.size, data=data)
        return Response(ProjectFileSerializer(row, context={"request": request}).data, status=status.HTTP_201_CREATED)

    def perform_destroy(self, instance):
        if instance.uploaded_by_id != self.request.user.id and instance.project.student_id != self.request.user.id:
            raise PermissionDenied("Only the uploader or the project owner can delete a file.")
        instance.delete()

    @action(detail=True, methods=["get"])
    def download(self, request, pk=None):
        row = ProjectFile.objects.filter(pk=pk, project__in=accessible_projects(request.user)).first()
        if row is None:
            raise NotFound("File not found.")
        response = HttpResponse(bytes(row.data), content_type="application/octet-stream")  # never rendered in the browser
        safe = row.name.replace('"', "")
        response["Content-Disposition"] = f'attachment; filename="{safe}"'
        response["X-Content-Type-Options"] = "nosniff"
        return response


class HackathonViewSet(ScopedViewSet):
    serializer_class = HackathonSerializer
    queryset = Hackathon.objects.all()

    def perform_create(self, serializer):
        project = get_project(self.request.user, self.request.data.get("project"))
        serializer.save(project=project, created_by=self.request.user)

    def perform_update(self, serializer):
        serializer.save(project=serializer.instance.project)

    def perform_destroy(self, instance):
        if instance.project.student_id != self.request.user.id and instance.created_by_id != self.request.user.id:
            raise PermissionDenied("Only the project owner or the person who added it can delete this.")
        instance.delete()
