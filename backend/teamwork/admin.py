from django.contrib import admin

from .models import Milestone, ProjectComment, ProjectInvite, ProjectMember, ProjectPlan, TeamTask, Hackathon, ProjectFile

class ProjectFileAdmin(admin.ModelAdmin):
    list_display = ("name", "project", "size", "created_at")
    exclude = ("data",)


admin.site.register(ProjectFile, ProjectFileAdmin)
for model in (ProjectMember, ProjectInvite, Milestone, TeamTask, ProjectComment, ProjectPlan, Hackathon):
    admin.site.register(model)
