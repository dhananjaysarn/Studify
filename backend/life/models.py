from django.conf import settings
from django.db import models


class Habit(models.Model):
    class Kind(models.TextChoices):
        HABIT = "habit", "Habit"
        WELLNESS = "wellness", "Healthy habit"
        FITNESS = "fitness", "Fitness goal"

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="habits")
    name = models.CharField(max_length=120)
    kind = models.CharField(max_length=12, choices=Kind.choices, default=Kind.HABIT)
    target_per_week = models.PositiveSmallIntegerField(default=7)
    archived = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [models.Index(fields=["owner", "archived"])]


class HabitCheckin(models.Model):
    habit = models.ForeignKey(Habit, on_delete=models.CASCADE, related_name="checkins")
    date = models.DateField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["habit", "date"], name="one_checkin_per_day")]


class Expense(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="expenses")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    category = models.CharField(max_length=40, default="Other")
    note = models.CharField(max_length=200, blank=True)
    date = models.DateField()

    class Meta:
        ordering = ("-date", "-id")
        indexes = [models.Index(fields=["owner", "date"])]


class WellnessEntry(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="wellness_entries")
    date = models.DateField()
    mood = models.PositiveSmallIntegerField()
    stress = models.PositiveSmallIntegerField()
    sleep_hours = models.DecimalField(max_digits=3, decimal_places=1, null=True, blank=True)
    journal = models.TextField(blank=True, max_length=2000)

    class Meta:
        ordering = ("-date",)
        constraints = [models.UniqueConstraint(fields=["owner", "date"], name="one_wellness_entry_per_day")]
