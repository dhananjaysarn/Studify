from rest_framework.routers import DefaultRouter

from .views import ExpenseViewSet, HabitViewSet, WellnessViewSet

router = DefaultRouter()
router.register("habits", HabitViewSet, basename="habit")
router.register("expenses", ExpenseViewSet, basename="expense")
router.register("wellness", WellnessViewSet, basename="wellness")
urlpatterns = router.urls
