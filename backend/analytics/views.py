from datetime import timedelta

from django.db.models import Avg, Count, ExpressionWrapper, F, FloatField, Q, Sum
from django.utils import timezone
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView


def _rate(part, total):
    return round(part / total * 100) if total else None


class DashboardAnalyticsView(APIView):
    """Dashboard numbers. Each table is counted with ONE grouped query (not one query per number), so the cost stays flat as a student's data grows."""
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        user = request.user
        now = timezone.now()
        today = timezone.localdate()
        a = user.assignments.aggregate(
            total=Count("id"), completed=Count("id", filter=Q(status="completed")),
            overdue=Count("id", filter=Q(deadline__lt=now) & ~Q(status="completed")),
            upcoming=Count("id", filter=Q(deadline__date__gte=today, deadline__date__lte=today + timedelta(days=7)) & ~Q(status="completed")),
        )
        t = user.productivity_tasks.aggregate(total=Count("id"), completed=Count("id", filter=Q(completed=True)))
        g = user.goals.aggregate(total=Count("id"), completed=Count("id", filter=Q(status="completed")))
        subj = user.subjects.aggregate(total=Count("id"), progress=Avg("progress"))
        att = user.attendance_records.aggregate(total=Count("id"), attended=Count("id", filter=Q(attended=True)))
        res = user.academic_results.aggregate(
            total=Count("id"), pct=Avg(ExpressionWrapper(F("marks") * 100.0 / F("total_marks"), output_field=FloatField())),
        )
        notes = user.notes.count()
        mats = user.study_materials.aggregate(total=Count("id"), saved=Count("id", filter=Q(saved=True)))
        skills = user.career_skills.aggregate(total=Count("id"), avg=Avg("progress"))
        return Response({
            "assignments": {"total": a["total"], "completed": a["completed"], "overdue": a["overdue"]},
            "productivity": {"tasks_total": t["total"], "tasks_completed": t["completed"], "completion_rate": _rate(t["completed"], t["total"])},
            "goals": {"total": g["total"], "completed": g["completed"], "completion_rate": _rate(g["completed"], g["total"])},
            "academic": {
                "subjects": subj["total"],
                "attendance_sessions": att["total"],
                "attendance_rate": round(att["attended"] / att["total"] * 100, 2) if att["total"] else None,
                "results_count": res["total"],
                "average_marks": round(res["pct"], 2) if res["total"] else None,
                "progress": round(subj["progress"]) if subj["total"] else None,
            },
            "learning": {"notes": notes, "materials": mats["total"], "saved_materials": mats["saved"]},
            "career": {
                "skills": skills["total"],
                "skill_readiness": round(skills["avg"]) if skills["total"] else None,
                "projects": user.projects.count(),
                "certifications": user.certifications.count(),
                "profile_ready": bool(getattr(user, "career_profile", None)),
            },
            "upcoming_deadlines": a["upcoming"],
            "data_state": "available" if (a["total"] or t["total"] or g["total"]) else "insufficient_data",
        })


class EmptyAnalyticsView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        return Response({"data_state": "insufficient_data", "message": "Not enough data yet."})
