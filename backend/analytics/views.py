from datetime import timedelta

from django.utils import timezone
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView


class DashboardAnalyticsView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        assignments = request.user.assignments.all()
        tasks = request.user.productivity_tasks.all()
        goals = request.user.goals.all()
        subjects = request.user.subjects.all()
        attendance = request.user.attendance_records.all()
        results = request.user.academic_results.all()
        notes = request.user.notes.all()
        materials = request.user.study_materials.all()
        skills = request.user.career_skills.all()
        projects = request.user.projects.all()
        certifications = request.user.certifications.all()
        total_tasks = tasks.count()
        total_goals = goals.count()
        return Response({
            "assignments": {
                "total": assignments.count(),
                "completed": assignments.filter(status="completed").count(),
                "overdue": assignments.filter(
                    deadline__lt=timezone.now()
                ).exclude(status="completed").count(),
            },
            "productivity": {
                "tasks_total": total_tasks,
                "tasks_completed": tasks.filter(completed=True).count(),
                "completion_rate": (
                    round(tasks.filter(completed=True).count() / total_tasks * 100)
                    if total_tasks else None
                ),
            },
            "goals": {
                "total": total_goals,
                "completed": goals.filter(status="completed").count(),
                "completion_rate": (
                    round(goals.filter(status="completed").count() / total_goals * 100)
                    if total_goals else None
                ),
            },
            "academic": {
                "subjects": subjects.count(),
                "attendance_sessions": attendance.count(),
                "attendance_rate": round(attendance.filter(attended=True).count() / attendance.count() * 100, 2) if attendance.exists() else None,
                "results_count": results.count(),
                "average_marks": round(sum(float(item.marks / item.total_marks * 100) for item in results) / results.count(), 2) if results.exists() else None,
                "progress": round(sum(subject.progress for subject in subjects) / subjects.count()) if subjects.exists() else None,
            },
            "learning": {
                "notes": notes.count(),
                "materials": materials.count(),
                "saved_materials": materials.filter(saved=True).count(),
            },
            "career": {
                "skills": skills.count(),
                "skill_readiness": round(sum(skill.progress for skill in skills) / skills.count()) if skills.exists() else None,
                "projects": projects.count(),
                "certifications": certifications.count(),
                "profile_ready": bool(getattr(request.user, "career_profile", None)),
            },
            "upcoming_deadlines": assignments.filter(
                deadline__date__gte=timezone.localdate(),
                deadline__date__lte=timezone.localdate() + timedelta(days=7),
            ).exclude(status="completed").count(),
            "data_state": (
                "available"
                if assignments.exists() or tasks.exists() or goals.exists()
                else "insufficient_data"
            ),
        })


class EmptyAnalyticsView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        return Response({"data_state": "insufficient_data", "message": "Not enough data yet."})
