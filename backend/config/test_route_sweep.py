"""Every URL must refuse anonymous callers unless it is on the short public list; odd ids must never cause a 500."""
import re
import uuid

from django.contrib.auth import get_user_model
from django.urls import get_resolver
from rest_framework.test import APITestCase

from connect.models import Community, Membership
from career.models import Project
from teamwork.models import ProjectMember

User = get_user_model()

PUBLIC = {
    "health/", "health/ready/", "auth/health/", "auth/register/", "auth/login/", "auth/v1-health/", "auth/refresh/",
    "api/auth/health/", "api/auth/register/", "api/auth/login/", "api/auth/v1-health/", "api/auth/refresh/",
    "api/v1/health/", "api/v1/auth/health/", "api/v1/auth/register/", "api/v1/auth/login/", "api/v1/auth/v1-health/",
    "api/v1/auth/refresh/", "api/v1/contact/",
    "api/v1/reviews/", "api/v1/connect/reviews/",  # public reviews: display name and text only
}


def _fill(route):
    route = re.sub(r"\(\?P<[^>]+>[^)]*\)", "1", route)
    route = re.sub(r"<uuid:[^>]+>", str(uuid.uuid4()), route)
    route = re.sub(r"<(?:int|str|slug|path)?:?[^>]*>", "1", route)
    return route.replace("^", "").replace("$", "").replace("\\.", ".").replace("\\", "")


def _routes(patterns, prefix=""):
    for p in patterns:
        s = prefix + str(p.pattern)
        if hasattr(p, "url_patterns"):
            yield from _routes(p.url_patterns, s)
        else:
            yield s


class AnonymousIsRefusedEverywhere(APITestCase):
    def tearDown(self):
        from django.core.cache import cache

        cache.clear()

    def test_every_route(self):
        checked, leaks = 0, []
        for route in _routes(get_resolver().url_patterns):
            if route.startswith("admin/") or "format" in route or "(?P<format" in route:
                continue
            path = "/" + _fill(route).lstrip("/")
            if path.lstrip("/") in PUBLIC:
                continue
            if path.lstrip("/").startswith(("api/v1/connect/reviews/", "api/v1/reviews/")) and path.endswith("/1/"):
                continue  # one public review, 404 when absent
            for method in ("get", "post", "put", "patch", "delete"):
                r = getattr(self.client, method)(path, {}, format="json")
                checked += 1
                if r.status_code not in (401, 403, 405):
                    leaks.append((method.upper(), path, r.status_code))
        self.assertGreater(checked, 500)
        self.assertEqual(leaks, [])


class OddInputNeverCrashes(APITestCase):
    def setUp(self):
        self.owner, self.member, self.outsider = (User.objects.create_user(n, password="x", email=f"{n}@x.io") for n in ("own", "mem", "out"))
        self.group = Community.objects.create(name="g", kind="group", created_by=self.owner)
        for u in (self.owner, self.member):
            Membership.objects.create(community=self.group, user=u)
        self.project = Project.objects.create(student=self.owner, name="p")
        ProjectMember.objects.create(project=self.project, user=self.member)

    def test_non_numeric_ids_are_client_errors(self):
        self.client.force_authenticate(self.owner)
        base = f"/api/v1/connect/communities/{self.group.pk}/members/"
        for bad in ("abc", "1;drop", "9" * 40, "-1", ""):
            r = self.client.delete(base, {"user": bad}, format="json")
            self.assertLess(r.status_code, 500, (bad, r.status_code))
            r = self.client.post(f"/api/v1/connect/communities/{self.group.pk}/members/role/", {"user": bad, "mod": True}, format="json")
            self.assertLess(r.status_code, 500, (bad, r.status_code))


class TeamMembersAreIsolated(APITestCase):
    def setUp(self):
        self.owner, self.member, self.outsider = (User.objects.create_user(n, password="x") for n in ("own", "mem", "out"))
        self.project = Project.objects.create(student=self.owner, name="p")
        self.row = ProjectMember.objects.create(project=self.project, user=self.member)

    def test_outsider_cannot_list_or_remove(self):
        self.client.force_authenticate(self.outsider)
        self.assertEqual(self.client.get(f"/api/v1/teamwork/members/?project={self.project.pk}").status_code, 404)
        self.assertEqual(self.client.delete(f"/api/v1/teamwork/members/{self.row.pk}/").status_code, 404)
        self.assertTrue(ProjectMember.objects.filter(pk=self.row.pk).exists())

    def test_member_cannot_remove_other_members_but_can_leave(self):
        other = User.objects.create_user("third", password="x")
        other_row = ProjectMember.objects.create(project=self.project, user=other)
        self.client.force_authenticate(self.member)
        self.assertEqual(self.client.delete(f"/api/v1/teamwork/members/{other_row.pk}/").status_code, 403)
        self.assertEqual(self.client.delete(f"/api/v1/teamwork/members/{self.row.pk}/").status_code, 204)

    def test_bad_project_ids(self):
        self.client.force_authenticate(self.owner)
        for bad in ("abc", "", "99999999999999999999", "1 OR 1=1"):
            self.assertEqual(self.client.get("/api/v1/teamwork/members/", {"project": bad}).status_code, 404)
