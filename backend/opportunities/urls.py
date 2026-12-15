from rest_framework.routers import DefaultRouter
from .views import ApplicationViewSet, OpportunityViewSet

router = DefaultRouter()
router.register("opportunities", OpportunityViewSet, basename="opportunity")
router.register("applications", ApplicationViewSet, basename="application")
urlpatterns = router.urls
