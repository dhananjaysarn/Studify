from rest_framework import serializers
from .models import Goal, ProductivityTask, RoadmapItem


class GoalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Goal
        exclude = ("student",)

    def validate_progress(self, value):
        if value > 100:
            raise serializers.ValidationError("Progress must be between 0 and 100.")
        return value


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductivityTask
        exclude = ("student",)


class RoadmapSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoadmapItem
        exclude = ("student",)
