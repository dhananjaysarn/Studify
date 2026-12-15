from django.urls import path

from .views import ContentView, JobsView, SearchView, SourcesView

urlpatterns = [path("search/", SearchView.as_view(), name="library-search"), path("content/", ContentView.as_view(), name="library-content"),
               path("sources/", SourcesView.as_view(), name="library-sources"), path("jobs/", JobsView.as_view(), name="library-jobs")]
