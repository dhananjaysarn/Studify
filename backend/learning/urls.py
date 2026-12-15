from rest_framework.routers import DefaultRouter
from .views import NoteViewSet, PaperAttemptViewSet, PracticalSubmissionViewSet, SavedPaperViewSet, StudyMaterialViewSet

router = DefaultRouter()
from .paper_views import PaperViewSet
router.register("papers", PaperViewSet, basename="paper")
router.register("notes", NoteViewSet, basename="note")
router.register("materials", StudyMaterialViewSet, basename="material")
router.register("paper-attempts", PaperAttemptViewSet, basename="paper-attempt")
router.register("saved-papers", SavedPaperViewSet, basename="saved-paper")
router.register("practical-submissions", PracticalSubmissionViewSet, basename="practical-submission")
urlpatterns = router.urls
