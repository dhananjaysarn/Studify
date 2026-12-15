from datetime import date

from django.db import IntegrityError
from accounts.models import Role
from accounts.permissions import HasRole
from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Opportunity, OpportunityApplication
from .serializers import ApplicationSerializer, OpportunitySerializer


class OpportunityViewSet(viewsets.ModelViewSet):
    """Everyone signed in can read and save. Only staff (with a second factor) can add or edit opportunities."""
    serializer_class = OpportunitySerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve", "save"):
            return [permissions.IsAuthenticated()]
        return [HasRole.of(Role.MODERATOR, Role.ADMIN, Role.SUPER_ADMIN)()]

    def perform_create(self, serializer):
        serializer.save(last_verified=date.today())  # the staff member adding it is vouching for the official link

    def perform_update(self, serializer):
        serializer.save(last_verified=date.today())

    def get_queryset(self):
        queryset = Opportunity.objects.all()
        search = self.request.query_params.get("search")
        kind = self.request.query_params.get("type")
        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(organization__icontains=search))
        if kind:
            queryset = queryset.filter(opportunity_type=kind)
        return queryset

    @action(detail=True, methods=("post", "delete"))
    def save(self, request, pk=None):
        opportunity = self.get_object()
        if request.method == "DELETE":
            OpportunityApplication.objects.filter(student=request.user, opportunity=opportunity).delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        try:
            application, _ = OpportunityApplication.objects.get_or_create(student=request.user, opportunity=opportunity)
        except IntegrityError:
            application = OpportunityApplication.objects.get(student=request.user, opportunity=opportunity)
        return Response(ApplicationSerializer(application).data, status=status.HTTP_201_CREATED)


class ApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = ApplicationSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return OpportunityApplication.objects.filter(student=self.request.user).select_related("opportunity")

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)
