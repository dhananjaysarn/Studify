"""Direct-message privacy, and list pages whose query count must not grow with the number of rows."""
from datetime import date

from django.contrib.auth import get_user_model
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APITestCase

from academics.models import Subject
from career.models import Project
from connect.models import Comment, Community, Membership, Post
from life.models import Habit
from teamwork.models import Milestone, ProjectComment, TeamTask

User = get_user_model()


class DirectMessagePostsArePrivate(APITestCase):
    def setUp(self):
        self.a, self.b, self.x = (User.objects.create_user(n, password="x") for n in "abx")
        dm = Community.objects.create(name="dm-a-b", kind="dm", created_by=self.a)
        for u in (self.a, self.b):
            Membership.objects.create(community=dm, user=u)
        post = Post.objects.create(community=dm, author=self.a, title="secret", body="secret")
        Comment.objects.create(post=post, author=self.a, body="secret")
        self.post = post

    def rows(self, user, url):
        self.client.force_authenticate(user)
        data = self.client.get(url).data
        return data.get("results", data) if isinstance(data, dict) else data

    def test_outsider_sees_nothing_and_members_still_do(self):
        for url in ("/api/v1/connect/posts/", "/api/v1/connect/comments/"):
            self.assertEqual(len(self.rows(self.x, url)), 0, url)
            self.assertEqual(len(self.rows(self.b, url)), 1, url)
        self.client.force_authenticate(self.x)
        self.assertEqual(self.client.get(f"/api/v1/connect/posts/{self.post.pk}/").status_code, 404)


class ListQueriesStayFlat(APITestCase):
    def setUp(self):
        self.u = User.objects.create_user("q", password="x")
        self.client.force_authenticate(self.u)

    def count(self, url):
        with CaptureQueriesContext(connection) as c:
            self.assertEqual(self.client.get(url).status_code, 200)
        return len(c)

    def test_flat(self):
        def add(i):
            Habit.objects.create(owner=self.u, name=f"h{i}")
            Subject.objects.create(student=self.u, name=f"s{i}", code=f"c{i}")
            p = Project.objects.create(student=self.u, name=f"p{i}")
            m = Milestone.objects.create(project=p, title=f"m{i}")
            TeamTask.objects.create(project=p, milestone=m, title="t", assignee=self.u, created_by=self.u)
            ProjectComment.objects.create(project=p, author=self.u, text="hi")

        urls = ["/api/v1/life/habits/", "/api/v1/academics/subjects/"] + [f"/api/v1/teamwork/{n}/" for n in ("projects", "milestones", "tasks", "comments")]
        add(0)
        one = {u: self.count(u) for u in urls}
        for i in range(1, 6):
            add(i)
        for u in urls:
            self.assertLessEqual(self.count(u), one[u] + 1, u)
