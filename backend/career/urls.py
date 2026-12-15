from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import CareerProfileView, CertificationViewSet, InterviewAttemptView, InterviewQuestionView, ProjectViewSet, ResumeView, SkillViewSet

router = DefaultRouter()
router.register("career/profile", CareerProfileView, basename="career-profile")
router.register("career/resume", ResumeView, basename="resume")
router.register("skills", SkillViewSet, basename="skill")
router.register("projects", ProjectViewSet, basename="project")
router.register("certifications", CertificationViewSet, basename="certification")
urlpatterns = [
    path("career/profile/me/", CareerProfileView.as_view({"get": "retrieve", "patch": "partial_update"}), name="career-profile-me"),
    path("career/resume/me/", ResumeView.as_view({"get": "retrieve", "patch": "partial_update"}), name="career-resume-me"),
    path("career/interview/questions/", InterviewQuestionView.as_view()),
    path("career/interview/attempts/", InterviewAttemptView.as_view()),
] + router.urls
