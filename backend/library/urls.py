from django.urls import path

from .views import ContentView, HackathonsView, JobsView, LiveCardsView, SearchView, TrackerView, SourcesView

urlpatterns = [path("search/", SearchView.as_view(), name="library-search"), path("content/", ContentView.as_view(), name="library-content"),
               path("sources/", SourcesView.as_view(), name="library-sources"), path("hackathons/", HackathonsView.as_view(), name="library-hackathons"), path("jobs/", JobsView.as_view(), name="library-jobs"), path("live/", LiveCardsView.as_view(), name="library-live"), path("tracker/", TrackerView.as_view(), name="library-tracker")]
