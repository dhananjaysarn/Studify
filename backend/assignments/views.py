from django.db.models import Q
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from django.utils import timezone
from rest_framework.response import Response
from .models import Assignment, AssignmentSubmission
from .serializers import AssignmentSerializer, AssignmentSubmissionSerializer


class AssignmentViewSet(viewsets.ModelViewSet):
    serializer_class = AssignmentSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        queryset = Assignment.objects.filter(student=self.request.user)
        status = self.request.query_params.get("status")
        search = self.request.query_params.get("search")
        if status:
            queryset = queryset.filter(status=status)
        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(subject__icontains=search))
        return queryset

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    @action(detail=True, methods=("patch",))
    def complete(self, request, pk=None):
        assignment = self.get_object()
        assignment.status = "completed"
        assignment.progress = 100
        assignment.save(update_fields=("status", "progress", "updated_at"))
        return Response(self.get_serializer(assignment).data)

    @action(detail=True, methods=("get", "put", "patch"), url_path="submission")
    def submission(self, request, pk=None):
        assignment = self.get_object()
        submission, _ = AssignmentSubmission.objects.get_or_create(
            assignment=assignment, student=request.user
        )
        if request.method == "GET":
            return Response(AssignmentSubmissionSerializer(submission).data)
        serializer = AssignmentSubmissionSerializer(submission, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        submission = serializer.save()
        if submission.status == "submitted" and submission.submitted_at is None:
            submission.submitted_at = timezone.now()
            submission.save(update_fields=("submitted_at", "updated_at"))
        return Response(AssignmentSubmissionSerializer(submission).data)
