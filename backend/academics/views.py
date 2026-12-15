from django.db.models import Count, Q
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import AttendanceRecord, Result, Subject, TimetableItem
from .serializers import AttendanceRecordSerializer, ResultSerializer, SubjectSerializer, TimetableSerializer


class SubjectViewSet(viewsets.ModelViewSet):
    serializer_class = SubjectSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        queryset = Subject.objects.filter(student=self.request.user).prefetch_related("attendance_records")
        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(Q(name__icontains=search) | Q(code__icontains=search))
        return queryset

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    @action(detail=False, methods=("get",))
    def attendance(self, request):
        records = AttendanceRecord.objects.filter(student=request.user).values("subject_id").annotate(
            total=Count("id"), attended=Count("id", filter=Q(attended=True))
        )
        by_subject = {row["subject_id"]: row for row in records}
        data = []
        for subject in self.get_queryset():
            row = by_subject.get(subject.id, {"total": 0, "attended": 0})
            total, attended = row["total"], row["attended"]
            percentage = round(attended / total * 100, 2) if total else 0
            data.append({"subject_id": subject.id, "subject": subject.name, "attended": attended, "total": total, "percentage": percentage, "warning": percentage < 75 if total else False})
        return Response(data)


class AttendanceViewSet(viewsets.ModelViewSet):
    serializer_class = AttendanceRecordSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return AttendanceRecord.objects.filter(student=self.request.user).select_related("subject")

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)


class TimetableViewSet(viewsets.ModelViewSet):
    serializer_class = TimetableSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return TimetableItem.objects.filter(student=self.request.user).select_related("subject")

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)


class ResultViewSet(viewsets.ModelViewSet):
    serializer_class = ResultSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return Result.objects.filter(student=self.request.user).select_related("subject")

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)
