from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import CommentViewSet, HackathonViewSet, PlanView, ProjectFileViewSet, InviteViewSet, MemberViewSet, MilestoneViewSet, TeamProjectViewSet, TeamTaskViewSet

router = DefaultRouter()
router.register("teamwork/projects", TeamProjectViewSet, basename="team-project")
router.register("teamwork/milestones", MilestoneViewSet, basename="team-milestone")
router.register("teamwork/tasks", TeamTaskViewSet, basename="team-task")
router.register("teamwork/comments", CommentViewSet, basename="team-comment")
router.register("teamwork/members", MemberViewSet, basename="team-member")
router.register("teamwork/invites", InviteViewSet, basename="team-invite")
router.register("teamwork/files", ProjectFileViewSet, basename="team-file")
router.register("teamwork/hackathons", HackathonViewSet, basename="team-hackathon")

urlpatterns = [path("teamwork/plan/", PlanView.as_view(), name="team-plan"), *router.urls]
