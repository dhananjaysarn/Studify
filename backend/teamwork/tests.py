from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from career.models import Project
from notifications.models import Notification

from .models import ProjectMember, TeamTask

User = get_user_model()
API = "/api/v1/teamwork/"


class TeamworkTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner@x.com", "owner@x.com", "Pass12345!", first_name="Olivia")
        self.mate = User.objects.create_user("mate@x.com", "mate@x.com", "Pass12345!", first_name="Mate")
        self.stranger = User.objects.create_user("stranger@x.com", "stranger@x.com", "Pass12345!", first_name="Sam")
        self.project = Project.objects.create(student=self.owner, name="Campus App")

    def as_user(self, user):
        client = APIClient()  # one client per person so two users can be used in the same test
        client.force_authenticate(user)
        return client

    @staticmethod
    def rows(response):
        data = response.json()
        return data["results"] if isinstance(data, dict) else data

    def join(self, user):
        ProjectMember.objects.create(project=self.project, user=user)

    # ---- visibility
    def test_projects_list_shows_own_and_joined_only(self):
        other = Project.objects.create(student=self.stranger, name="Private")
        self.join(self.mate)
        names = [p["name"] for p in self.rows(self.as_user(self.mate).get(API + "projects/"))]
        self.assertEqual(names, ["Campus App"])
        self.assertEqual(self.as_user(self.mate).get(f"{API}projects/{other.id}/").status_code, 404)

    def test_outsider_cannot_read_or_write(self):
        c = self.as_user(self.stranger)
        self.assertEqual(self.rows(c.get(f"{API}tasks/?project={self.project.id}")), [])
        self.assertEqual(c.post(API + "tasks/", {"project": self.project.id, "title": "hack"}, format="json").status_code, 400)
        self.assertEqual(c.post(API + "comments/", {"project": self.project.id, "text": "hi"}, format="json").status_code, 400)
        self.assertEqual(c.get(f"{API}members/?project={self.project.id}").status_code, 404)

    # ---- milestones
    def test_only_owner_manages_milestones(self):
        self.join(self.mate)
        r = self.as_user(self.owner).post(API + "milestones/", {"project": self.project.id, "title": "Design", "due_date": "2026-12-30"}, format="json")
        self.assertEqual(r.status_code, 201)
        mid = r.json()["id"]
        m = self.as_user(self.mate)
        self.assertEqual(m.get(f"{API}milestones/?project={self.project.id}").status_code, 200)
        self.assertEqual(m.post(API + "milestones/", {"project": self.project.id, "title": "Nope"}, format="json").status_code, 403)
        self.assertEqual(m.patch(f"{API}milestones/{mid}/", {"status": "Done"}, format="json").status_code, 403)
        o = self.as_user(self.owner)
        self.assertEqual(o.patch(f"{API}milestones/{mid}/", {"status": "Done"}, format="json").status_code, 200)
        self.assertEqual(o.delete(f"{API}milestones/{mid}/").status_code, 204)

    # ---- tasks + assignment
    def test_task_assignment_rules_and_notification(self):
        self.join(self.mate)
        o = self.as_user(self.owner)
        bad = o.post(API + "tasks/", {"project": self.project.id, "title": "X", "assignee": self.stranger.id}, format="json")
        self.assertEqual(bad.status_code, 400)
        ok = o.post(API + "tasks/", {"project": self.project.id, "title": "Build login", "assignee": self.mate.id}, format="json")
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(ok.json()["assignee_detail"]["name"], "Mate")
        self.assertTrue(Notification.objects.filter(student=self.mate, title="New task assigned").exists())
        tid = ok.json()["id"]
        m = self.as_user(self.mate)
        self.assertEqual(m.patch(f"{API}tasks/{tid}/", {"status": "doing"}, format="json").status_code, 200)
        self.assertEqual(self.rows(m.get(f"{API}tasks/?project={self.project.id}&assignee=me"))[0]["status"], "doing")
        # a teammate who did not create it cannot delete it, the owner can
        self.assertEqual(m.delete(f"{API}tasks/{tid}/").status_code, 403)
        self.assertEqual(o.delete(f"{API}tasks/{tid}/").status_code, 204)

    def test_milestone_must_belong_to_same_project(self):
        other = Project.objects.create(student=self.owner, name="Other")
        ms = self.as_user(self.owner).post(API + "milestones/", {"project": other.id, "title": "M"}, format="json").json()
        r = self.as_user(self.owner).post(API + "tasks/", {"project": self.project.id, "title": "T", "milestone": ms["id"]}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_progress_follows_task_completion(self):
        o = self.as_user(self.owner)
        for title, st in (("a", "done"), ("b", "todo")):
            o.post(API + "tasks/", {"project": self.project.id, "title": title, "status": st}, format="json")
        row = o.get(f"{API}projects/{self.project.id}/").json()
        self.assertEqual((row["task_total"], row["task_done"], row["progress"], row["role"]), (2, 1, 50, "owner"))

    # ---- invitations / team
    def test_invite_accept_flow_by_studify_id(self):
        pid = self.mate.profile.personal_id
        o = self.as_user(self.owner)
        r = o.post(API + "invites/", {"project": self.project.id, "identifier": pid}, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(o.post(API + "invites/", {"project": self.project.id, "identifier": pid}, format="json").status_code, 400)  # duplicate
        self.assertEqual(o.post(API + "invites/", {"project": self.project.id, "identifier": "nobody@x.com"}, format="json").status_code, 400)
        self.assertEqual(o.post(API + "invites/", {"project": self.project.id, "identifier": "owner@x.com"}, format="json").status_code, 400)  # self
        m = self.as_user(self.mate)
        inv = self.rows(m.get(API + "invites/"))
        self.assertEqual(len(inv), 1)
        self.assertEqual(m.post(f"{API}invites/{inv[0]['id']}/accept/").status_code, 200)
        self.assertTrue(ProjectMember.objects.filter(project=self.project, user=self.mate).exists())
        self.assertEqual(m.post(API + "comments/", {"project": self.project.id, "text": "Hello team"}, format="json").status_code, 201)

    def test_decline_and_non_owner_cannot_invite(self):
        self.join(self.mate)
        r = self.as_user(self.mate).post(API + "invites/", {"project": self.project.id, "identifier": "stranger@x.com"}, format="json")
        self.assertEqual(r.status_code, 403)
        self.as_user(self.owner).post(API + "invites/", {"project": self.project.id, "identifier": "stranger@x.com"}, format="json")
        s = self.as_user(self.stranger)
        inv = self.rows(s.get(API + "invites/"))
        self.assertEqual(s.post(f"{API}invites/{inv[0]['id']}/decline/").status_code, 200)
        self.assertFalse(ProjectMember.objects.filter(project=self.project, user=self.stranger).exists())
        # somebody else's invitation cannot be answered
        self.assertEqual(self.as_user(self.mate).post(f"{API}invites/{inv[0]['id']}/accept/").status_code, 404)

    def test_remove_and_leave(self):
        self.join(self.mate)
        member = ProjectMember.objects.get(project=self.project, user=self.mate)
        t = TeamTask.objects.create(project=self.project, title="T", assignee=self.mate, created_by=self.owner)
        listing = self.as_user(self.owner).get(f"{API}members/?project={self.project.id}").json()
        self.assertEqual([x["role"] for x in listing], ["owner", "member"])
        self.assertEqual(self.as_user(self.stranger).delete(f"{API}members/{member.id}/").status_code, 404)
        self.assertEqual(self.as_user(self.mate).delete(f"{API}members/{member.id}/").status_code, 204)  # leave
        t.refresh_from_db()
        self.assertIsNone(t.assignee)  # their tasks become unassigned

    # ---- discussion
    def test_comments_visible_to_team_and_delete_rules(self):
        self.join(self.mate)
        c = self.as_user(self.mate).post(API + "comments/", {"project": self.project.id, "text": "  First!  "}, format="json")
        self.assertEqual(c.status_code, 201)
        self.assertEqual(c.json()["text"], "First!")
        cid = c.json()["id"]
        self.assertEqual(self.as_user(self.mate).post(API + "comments/", {"project": self.project.id, "text": "   "}, format="json").status_code, 400)
        seen = self.rows(self.as_user(self.owner).get(f"{API}comments/?project={self.project.id}"))
        self.assertEqual(len(seen), 1)
        self.assertEqual(self.as_user(self.stranger).delete(f"{API}comments/{cid}/").status_code, 404)
        self.assertEqual(self.as_user(self.owner).delete(f"{API}comments/{cid}/").status_code, 204)  # owner moderates


    # ---- shared plan
    def test_plan_is_shared_by_the_team_and_private_to_outsiders(self):
        self.join(self.mate)
        o, m, x = self.as_user(self.owner), self.as_user(self.mate), self.as_user(self.stranger)
        url = f"{API}plan/"
        self.assertEqual(o.get(f"{url}?project={self.project.id}").json()["data"], {})
        saved = o.put(url, {"project": self.project.id, "data": {"problem": "  Students lose notes  ", "pitch": "Notes that find you", "evil": "ignored"}}, format="json")
        self.assertEqual(saved.status_code, 200)
        self.assertEqual(saved.json()["data"], {"problem": "Students lose notes", "pitch": "Notes that find you"})
        # a teammate sees it and can add to it without wiping the other sections
        self.assertEqual(m.get(f"{url}?project={self.project.id}").json()["data"]["problem"], "Students lose notes")
        merged = m.put(url, {"project": self.project.id, "data": {"audience": "College students"}}, format="json").json()["data"]
        self.assertEqual(set(merged), {"problem", "pitch", "audience"})
        # outsiders cannot read or write; bad input is rejected
        self.assertEqual(x.get(f"{url}?project={self.project.id}").status_code, 404)
        self.assertEqual(x.put(url, {"project": self.project.id, "data": {"problem": "hack"}}, format="json").status_code, 404)
        self.assertEqual(o.put(url, {"project": self.project.id, "data": {"mvp": "x" * 2001}}, format="json").status_code, 400)
        self.assertEqual(o.put(url, {"project": self.project.id, "data": "nope"}, format="json").status_code, 400)


    # ---- files
    def test_files_are_shared_downloadable_and_validated(self):
        from django.core.files.uploadedfile import SimpleUploadedFile

        self.join(self.mate)
        o, m, x = self.as_user(self.owner), self.as_user(self.mate), self.as_user(self.stranger)
        up = o.post(API + "files/", {"project": self.project.id, "file": SimpleUploadedFile("spec.pdf", b"%PDF-1.4 hello", content_type="application/pdf")}, format="multipart")
        self.assertEqual(up.status_code, 201)
        fid = up.json()["id"]
        self.assertNotIn("data", up.json())
        self.assertEqual([f["name"] for f in self.rows(m.get(f"{API}files/?project={self.project.id}"))], ["spec.pdf"])
        dl = m.get(f"{API}files/{fid}/download/")
        self.assertEqual((dl.status_code, bytes(dl.content)), (200, b"%PDF-1.4 hello"))
        self.assertIn("attachment", dl["Content-Disposition"])
        self.assertEqual(dl["X-Content-Type-Options"], "nosniff")
        self.assertEqual(x.get(f"{API}files/{fid}/download/").status_code, 404)
        self.assertEqual(self.rows(x.get(f"{API}files/?project={self.project.id}")), [])
        bad_type = m.post(API + "files/", {"project": self.project.id, "file": SimpleUploadedFile("run.exe", b"MZ")}, format="multipart")
        self.assertEqual(bad_type.status_code, 400)
        too_big = m.post(API + "files/", {"project": self.project.id, "file": SimpleUploadedFile("big.pdf", b"x" * (2 * 1024 * 1024 + 1))}, format="multipart")
        self.assertEqual(too_big.status_code, 400)
        self.assertEqual(x.post(API + "files/", {"project": self.project.id, "file": SimpleUploadedFile("a.txt", b"hi")}, format="multipart").status_code, 404)
        # a teammate cannot delete the owner's file, the uploader can
        self.assertEqual(m.delete(f"{API}files/{fid}/").status_code, 403)
        self.assertEqual(o.delete(f"{API}files/{fid}/").status_code, 204)

    # ---- hackathons
    def test_hackathon_tracking_for_the_team(self):
        self.join(self.mate)
        m, x = self.as_user(self.mate), self.as_user(self.stranger)
        made = m.post(API + "hackathons/", {"project": self.project.id, "name": "Smart India Hackathon", "url": "https://sih.gov.in", "deadline": "2026-12-30", "starts_on": "2026-12-20"}, format="json")
        self.assertEqual(made.status_code, 201)
        hid = made.json()["id"]
        self.assertEqual(self.as_user(self.owner).patch(f"{API}hackathons/{hid}/", {"status": "Registered"}, format="json").json()["status"], "Registered")
        self.assertEqual(m.post(API + "hackathons/", {"project": self.project.id, "name": "X", "url": "javascript:alert(1)"}, format="json").status_code, 400)
        self.assertEqual(m.post(API + "hackathons/", {"project": self.project.id, "name": "X", "starts_on": "2026-12-20", "deadline": "2026-12-01"}, format="json").status_code, 400)
        self.assertEqual(x.get(f"{API}hackathons/?project={self.project.id}").json() if False else self.rows(x.get(f"{API}hackathons/?project={self.project.id}")), [])
        self.assertEqual(x.post(API + "hackathons/", {"project": self.project.id, "name": "Hack"}, format="json").status_code, 400)
        third = User.objects.create_user("third@x.com", "third@x.com", "Pass12345!")
        self.join(third)
        self.assertEqual(self.as_user(third).delete(f"{API}hackathons/{hid}/").status_code, 403)
        self.assertEqual(m.delete(f"{API}hackathons/{hid}/").status_code, 204)
