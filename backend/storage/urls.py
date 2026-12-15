from django.urls import path

from .views import ActivityView, FileDetailView, FilesView, SavedMaterialDetailView, SavedMaterialView, StorageHealthView

urlpatterns = [
    path("activity/", ActivityView.as_view(), name="activity"),
    path("saved/", SavedMaterialView.as_view(), name="saved-material"),
    path("saved/<str:doc_id>/", SavedMaterialDetailView.as_view(), name="saved-material-detail"),
    path("files/", FilesView.as_view(), name="files"),
    path("files/<str:doc_id>/", FileDetailView.as_view(), name="file-detail"),
    path("system/storage/", StorageHealthView.as_view(), name="storage-health"),
]
