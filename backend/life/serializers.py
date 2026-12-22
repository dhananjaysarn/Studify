from datetime import date, timedelta

from rest_framework import serializers

from .models import Expense, Habit, WellnessEntry


class HabitSerializer(serializers.ModelSerializer):
    streak = serializers.SerializerMethodField()
    done_today = serializers.SerializerMethodField()
    week_count = serializers.SerializerMethodField()

    class Meta:
        model = Habit
        fields = ("id", "name", "kind", "target_per_week", "archived", "streak", "done_today", "week_count")

    def validate_target_per_week(self, v):
        if not 1 <= v <= 7:
            raise serializers.ValidationError("Must be between 1 and 7.")
        return v

    def _days(self, obj):
        return {c.date for c in obj.checkins.all()}  # uses the prefetch

    def get_streak(self, obj):
        days, d, n = self._days(obj), date.today(), 0
        if d not in days:
            d -= timedelta(days=1)
        while d in days:
            n += 1; d -= timedelta(days=1)
        return n

    def get_done_today(self, obj):
        return date.today() in self._days(obj)

    def get_week_count(self, obj):
        start = date.today() - timedelta(days=6)
        return sum(1 for d in self._days(obj) if d >= start)


class ExpenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Expense
        fields = ("id", "amount", "category", "note", "date")

    def validate_amount(self, v):
        if v <= 0 or v > 10_000_000:
            raise serializers.ValidationError("Enter an amount greater than 0.")
        return v


class WellnessSerializer(serializers.ModelSerializer):
    class Meta:
        model = WellnessEntry
        fields = ("id", "date", "mood", "stress", "sleep_hours", "journal")

    def _range(self, v, name):
        if not 1 <= v <= 5:
            raise serializers.ValidationError(f"{name} must be 1-5.")
        return v

    def validate_mood(self, v): return self._range(v, "Mood")
    def validate_stress(self, v): return self._range(v, "Stress")

    def validate_sleep_hours(self, v):
        if v is not None and not 0 <= v <= 24:
            raise serializers.ValidationError("Sleep must be 0-24 hours.")
        return v
