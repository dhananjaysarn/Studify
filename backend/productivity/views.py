from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Goal, ProductivityTask, RoadmapItem
from .serializers import GoalSerializer, RoadmapSerializer, TaskSerializer


class OwnedViewSet(viewsets.ModelViewSet):
    permission_classes = (permissions.IsAuthenticated,)

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)


class GoalViewSet(OwnedViewSet):
    serializer_class = GoalSerializer

    def get_queryset(self):
        return Goal.objects.filter(student=self.request.user)

    @action(detail=True, methods=("patch",))
    def complete(self, request, pk=None):
        goal = self.get_object()
        goal.status, goal.progress = "completed", 100
        goal.save(update_fields=("status", "progress", "updated_at"))
        return Response(self.get_serializer(goal).data)


class TaskViewSet(OwnedViewSet):
    serializer_class = TaskSerializer

    def get_queryset(self):
        return ProductivityTask.objects.filter(student=self.request.user)

    @action(detail=True, methods=("patch",))
    def toggle(self, request, pk=None):
        task = self.get_object()
        task.completed = not task.completed
        task.save(update_fields=("completed", "updated_at"))
        return Response(self.get_serializer(task).data)


class RoadmapViewSet(OwnedViewSet):
    serializer_class = RoadmapSerializer

    def get_queryset(self):
        return RoadmapItem.objects.filter(student=self.request.user)
