from datetime import date

from django.db import IntegrityError
from django.db.models import Sum
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Expense, Habit, HabitCheckin, WellnessEntry
from .serializers import ExpenseSerializer, HabitSerializer, WellnessSerializer


class OwnedViewSet(viewsets.ModelViewSet):
    """Every query is scoped to the signed-in user, so other people's ids simply 404 (no IDOR)."""

    def get_queryset(self):
        return self.queryset.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class HabitViewSet(OwnedViewSet):
    queryset = Habit.objects.prefetch_related("checkins")
    serializer_class = HabitSerializer

    @action(detail=True, methods=["post"])
    def checkin(self, request, pk=None):
        """Toggle today's check-in."""
        habit = self.get_object()
        existing = HabitCheckin.objects.filter(habit=habit, date=date.today())
        if existing.exists():
            existing.delete()
        else:
            HabitCheckin.objects.create(habit=habit, date=date.today())
        habit = self.get_queryset().get(pk=habit.pk)
        return Response(HabitSerializer(habit).data)


class ExpenseViewSet(OwnedViewSet):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer

    @action(detail=False, methods=["get"])
    def summary(self, request):
        today = date.today()
        qs = self.get_queryset().filter(date__year=today.year, date__month=today.month)
        by_cat = qs.values("category").annotate(total=Sum("amount")).order_by("-total")
        return Response({"month": today.strftime("%Y-%m"), "total": qs.aggregate(t=Sum("amount"))["t"] or 0,
                         "by_category": [{"category": r["category"], "total": r["total"]} for r in by_cat]})


class WellnessViewSet(OwnedViewSet):
    queryset = WellnessEntry.objects.all()
    serializer_class = WellnessSerializer

    def create(self, request, *args, **kwargs):
        try:
            return super().create(request, *args, **kwargs)
        except IntegrityError:
            return Response({"message": "You already logged this date. Edit that entry instead."}, status=status.HTTP_409_CONFLICT)
