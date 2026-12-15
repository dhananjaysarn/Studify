from rest_framework import serializers

from .maths import can_skip, must_attend, percentage
from .models import AttendanceSubject


class AttendanceSerializer(serializers.ModelSerializer):
    percentage = serializers.SerializerMethodField()
    can_skip = serializers.SerializerMethodField()
    must_attend = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    class Meta:
        model = AttendanceSubject
        fields = ("id", "name", "attended", "total", "target_percent", "percentage", "can_skip", "must_attend", "status")

    def get_percentage(self, o): return percentage(o.attended, o.total)
    def get_can_skip(self, o): return can_skip(o.attended, o.total, o.target_percent)
    def get_must_attend(self, o): return must_attend(o.attended, o.total, o.target_percent)

    def get_status(self, o):
        if o.total == 0:
            return "no_data"
        p = percentage(o.attended, o.total)
        return "safe" if p >= o.target_percent + 5 else "borderline" if p >= o.target_percent else "short"

    def validate_name(self, v):
        v = v.strip()
        if not v:
            raise serializers.ValidationError("Enter a subject name.")
        owner = self.context["request"].user
        clash = AttendanceSubject.objects.filter(owner=owner, name__iexact=v)
        if self.instance:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError("You already track a subject with this name.")
        return v

    def validate_target_percent(self, v):
        if not 1 <= v <= 100:
            raise serializers.ValidationError("Target must be 1-100.")
        return v

    def validate(self, data):
        a = data.get("attended", getattr(self.instance, "attended", 0))
        t = data.get("total", getattr(self.instance, "total", 0))
        if t > 5000:
            raise serializers.ValidationError({"total": "That looks too high."})
        if a > t:
            raise serializers.ValidationError({"attended": "Attended can't be more than total lectures."})
        return data
