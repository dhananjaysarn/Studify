from rest_framework.routers import DefaultRouter
from .views import GoalViewSet, RoadmapViewSet, TaskViewSet

router = DefaultRouter()
router.register("goals", GoalViewSet, basename="goal")
router.register("tasks", TaskViewSet, basename="task")
router.register("roadmap", RoadmapViewSet, basename="roadmap")
urlpatterns = router.urls
