from django.forms.models import model_to_dict


class StudentContextService:
    """Builds a bounded, ownership-filtered context for AI requests."""

    def __init__(self, student):
        self.student = student

    def build(self, areas=None):
        requested = set(areas or {
            "profile", "academics", "learning", "growth", "career", "discover",
        })
        context = {}
        if "profile" in requested:
            profile = getattr(self.student, "profile", None)
            if profile:
                context["profile"] = {
                    "college": profile.college,
                    "course": profile.course,
                    "semester": profile.semester,
                    "target_role": profile.target_role,
                }
        if "academics" in requested:
            context["assignments"] = list(
                self.student.assignments.values("title", "subject", "deadline", "status", "progress")[:20]
            )
        if "learning" in requested:
            context["notes"] = list(
                self.student.notes.values("title", "subject", "tags", "favorite")[:20]
            )
        if "growth" in requested:
            context["goals"] = list(
                self.student.goals.values("title", "category", "deadline", "progress", "status")[:20]
            )
            context["tasks"] = list(
                self.student.productivity_tasks.values("title", "priority", "completed", "due_date")[:20]
            )
            context["skills"] = list(
                self.student.career_skills.values("name", "category", "level", "progress", "target")[:20]
            )
        if "career" in requested:
            profile = getattr(self.student, "career_profile", None)
            if profile:
                context["career"] = model_to_dict(
                    profile, fields=("role", "industry", "target_date", "career_goal")
                )
            context["projects"] = list(
                self.student.projects.values("name", "technologies", "status", "progress")[:20]
            )
            context["certifications"] = list(
                self.student.certifications.values("name", "issuer", "status", "progress")[:20]
            )
        if "discover" in requested:
            context["applications"] = list(
                self.student.opportunity_applications.values(
                    "opportunity__title", "opportunity__organization", "status", "next_action"
                )[:20]
            )
        return context
