from rest_framework import serializers
from .models import CareerProfile, Certification, Project, ResumeData, Skill


class OwnedSerializer(serializers.ModelSerializer):
    class Meta:
        read_only_fields = ("student",)


class CareerProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = CareerProfile
        exclude = ("student",)


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        exclude = ("student",)

    def validate(self, attrs):
        for field in ("progress", "target"):
            if field in attrs and not 0 <= attrs[field] <= 100:
                raise serializers.ValidationError({field: "Must be between 0 and 100."})
        return attrs


class ProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        exclude = ("student",)


class CertificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Certification
        exclude = ("student",)


class ResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResumeData
        exclude = ("student",)
