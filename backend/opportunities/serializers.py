from rest_framework import serializers
from .models import Opportunity, OpportunityApplication


class OpportunitySerializer(serializers.ModelSerializer):
    def validate_official_url(self, v):
        if v and not v.lower().startswith("https://"):
            raise serializers.ValidationError("Official links must use https.")
        return v

    def validate_type(self, v):
        if v not in dict(Opportunity.TYPE_CHOICES):
            raise serializers.ValidationError(f"Choose one of: {', '.join(dict(Opportunity.TYPE_CHOICES))}.")
        return v

    def validate(self, data):
        if not data.get("official_url") and not getattr(self.instance, "official_url", ""):
            raise serializers.ValidationError({"official_url": "An official application link is required."})
        return data

    type = serializers.CharField(source="opportunity_type")
    match = serializers.SerializerMethodField()
    why_matches = serializers.SerializerMethodField()

    class Meta:
        model = Opportunity
        fields = "__all__"
        read_only_fields = ("opportunity_type", "last_verified", "created_at", "updated_at")
        extra_fields = ("match", "why_matches")

    def _student_facts(self):
        """The signed-in student's skills and target role, read from the database ONCE per request (not once per opportunity)."""
        request = self.context.get("request")
        student = request.user if request else None
        if not student or not student.is_authenticated:
            return None
        cache = self.context.setdefault("_student_facts", {})
        if "facts" not in cache:
            skills = {skill.name.lower(): skill.progress for skill in student.career_skills.all()}
            role = getattr(getattr(student, "profile", None), "target_role", "") or ""
            cache["facts"] = (skills, role)
        return cache["facts"]

    def get_match(self, obj):
        facts = self._student_facts()
        if not facts:
            return 0
        skills, role = facts
        required = [str(value).lower() for value in (obj.skills or obj.requirements or [])]
        matched = sum(1 for item in required if any(item in name or name in item for name in skills))
        skill_score = (matched / len(required) * 70) if required else 35
        role_score = 30 if role and (role.lower() in obj.title.lower() or role.lower() in obj.description.lower()) else 0
        return round(min(100, skill_score + role_score))

    def get_why_matches(self, obj):
        facts = self._student_facts()
        if not facts:
            return []
        skills, role = facts
        skill_names = list(skills)
        reasons = [f"{name} skill" for name in (obj.skills or []) if any(str(name).lower() in skill or skill in str(name).lower() for skill in skill_names)]
        if role and role.lower() in obj.title.lower():
            reasons.append("target role matches")
        return reasons


class ApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = OpportunityApplication
        exclude = ("student",)
