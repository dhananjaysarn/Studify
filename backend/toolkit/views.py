from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import AttendanceSubject
from .serializers import AttendanceSerializer


class AttendanceViewSet(viewsets.ModelViewSet):
    serializer_class = AttendanceSerializer

    def get_queryset(self):  # scoped to the signed-in student: other ids 404
        return AttendanceSubject.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["post"])
    def mark(self, request, pk=None):
        """Record one lecture: {"present": true|false}."""
        s = self.get_object()
        s.total += 1
        if request.data.get("present") is True:
            s.attended += 1
        s.save(update_fields=["attended", "total"])
        return Response(AttendanceSerializer(s).data)

    @action(detail=True, methods=["post"])
    def undo(self, request, pk=None):
        """Undo the last lecture you recorded: {"present": true|false} for what it was."""
        s = self.get_object()
        if s.total == 0:
            return Response(AttendanceSerializer(s).data)
        s.total -= 1
        if request.data.get("present") is True and s.attended > 0:
            s.attended -= 1
        s.attended = min(s.attended, s.total)
        s.save(update_fields=["attended", "total"])
        return Response(AttendanceSerializer(s).data)


import json

from rest_framework import status as http
from rest_framework.views import APIView

from .models import LearnerProfile

ALLOWED_KEYS = {"learner", "schedule", "links", "cgpa", "dues", "resume"}
MAX_BYTES = 20_000


class LearnerProfileView(APIView):
    def get(self, request):
        p = LearnerProfile.objects.filter(owner=request.user).first()
        return Response({"data": p.data if p else {}})

    def put(self, request):
        body = request.data
        if not isinstance(body, dict) or set(body) - ALLOWED_KEYS:
            return Response({"message": "Unexpected fields."}, status=http.HTTP_400_BAD_REQUEST)
        if len(json.dumps(body)) > MAX_BYTES:
            return Response({"message": "Profile data is too large."}, status=http.HTTP_413_REQUEST_ENTITY_TOO_LARGE)
        links = body.get("links", {})
        if not isinstance(links, dict) or any(not isinstance(v, str) or not v.lower().startswith(("https://", "http://")) for v in links.values()):
            return Response({"message": "Links must be web addresses."}, status=http.HTTP_400_BAD_REQUEST)
        old = LearnerProfile.objects.filter(owner=request.user).first()
        data = {**(old.data if old else {}), **body}  # each screen saves its own part without erasing the others
        if len(json.dumps(data)) > MAX_BYTES:
            return Response({"message": "Profile data is too large."}, status=http.HTTP_413_REQUEST_ENTITY_TOO_LARGE)
        p, _ = LearnerProfile.objects.update_or_create(owner=request.user, defaults={"data": data})
        return Response({"data": p.data})
