from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import ExamAttempt
from .models import Exam
from .serializers import ExamAttemptSerializer, ExamSerializer


class ExamViewSet(viewsets.ModelViewSet):
    serializer_class = ExamSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        queryset = Exam.objects.filter(student=self.request.user).prefetch_related("attempts")
        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(Q(subject__icontains=search) | Q(exam_type__icontains=search))
        return queryset

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    @action(detail=True, methods=("get", "post"), url_path="attempts")
    def attempts(self, request, pk=None):
        exam = self.get_object()
        if request.method == "GET":
            return Response(ExamAttemptSerializer(exam.attempts.all(), many=True).data)

        serializer = ExamAttemptSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        attempt = ExamAttempt.objects.create(exam=exam, **serializer.validated_data)
        return Response(ExamAttemptSerializer(attempt).data, status=status.HTTP_201_CREATED)

# Create your views here.
