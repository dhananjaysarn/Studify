from django.db.models import Q
from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Note, PaperAttemptRecord, PracticalSubmissionRecord, SavedPaper, StudyMaterial
from .serializers import (
    NoteSerializer,
    PaperAttemptRecordSerializer,
    PracticalSubmissionSerializer,
    SavedPaperSerializer,
    StudyMaterialSerializer,
)


class NoteViewSet(viewsets.ModelViewSet):
    serializer_class = NoteSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        queryset = Note.objects.filter(student=self.request.user)
        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(content__icontains=search))
        return queryset

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    @action(detail=True, methods=("patch",))
    def favorite(self, request, pk=None):
        note = self.get_object()
        note.favorite = not note.favorite
        note.save(update_fields=("favorite", "updated_at"))
        return Response(self.get_serializer(note).data)


class StudyMaterialViewSet(viewsets.ModelViewSet):
    serializer_class = StudyMaterialSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return StudyMaterial.objects.filter(student=self.request.user)

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    @action(detail=True, methods=("patch",))
    def save(self, request, pk=None):
        material = self.get_object()
        material.saved = not material.saved
        material.save(update_fields=("saved", "updated_at"))
        return Response(self.get_serializer(material).data)


class PaperAttemptViewSet(viewsets.ModelViewSet):
    serializer_class = PaperAttemptRecordSerializer
    permission_classes = (permissions.IsAuthenticated,)
    http_method_names = ("get", "post", "head", "options")

    def get_queryset(self):
        return PaperAttemptRecord.objects.filter(student=self.request.user)

    def perform_create(self, serializer):
        payload = dict(serializer.validated_data.get("payload") or {})
        evaluations = payload.get("evaluations")
        total_marks = payload.get("totalMarks")
        if not isinstance(evaluations, dict) or not isinstance(total_marks, (int, float)) or total_marks <= 0:
            raise serializers.ValidationError({"payload": "A paper attempt must include evaluations and a positive totalMarks."})
        awarded = 0.0
        for evaluation in evaluations.values():
            if not isinstance(evaluation, dict):
                raise serializers.ValidationError({"payload": "Invalid evaluation data."})
            marks = evaluation.get("marksObtained", 0)
            maximum = evaluation.get("maxMarks", 0)
            if not isinstance(marks, (int, float)) or not isinstance(maximum, (int, float)) or marks < 0 or marks > maximum:
                raise serializers.ValidationError({"payload": "Evaluation marks are invalid."})
            awarded += marks
        payload["marksObtained"] = awarded
        payload["percentage"] = round(awarded / total_marks * 100, 2)
        serializer.save(student=self.request.user, payload=payload)


class SavedPaperViewSet(viewsets.ModelViewSet):
    serializer_class = SavedPaperSerializer
    permission_classes = (permissions.IsAuthenticated,)
    http_method_names = ("get", "post", "delete", "head", "options")

    def get_queryset(self):
        return SavedPaper.objects.filter(student=self.request.user)

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    @action(detail=False, methods=("post",))
    def toggle(self, request):
        paper_id = str(request.data.get("paper_id", "")).strip()
        if not paper_id:
            return Response({"paper_id": "This field is required."}, status=400)
        saved, created = SavedPaper.objects.get_or_create(student=request.user, paper_id=paper_id)
        if not created:
            saved.delete()
            return Response({"paper_id": paper_id, "saved": False})
        return Response({**SavedPaperSerializer(saved).data, "saved": True}, status=201)


class PracticalSubmissionViewSet(viewsets.ModelViewSet):
    serializer_class = PracticalSubmissionSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return PracticalSubmissionRecord.objects.filter(student=self.request.user)

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    def create(self, request, *args, **kwargs):
        practical_id = str(request.data.get("practical_id", "")).strip()
        if not practical_id:
            return Response({"practical_id": "This field is required."}, status=400)
        submission, _ = PracticalSubmissionRecord.objects.get_or_create(
            student=request.user, practical_id=practical_id
        )
        serializer = self.get_serializer(submission, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
