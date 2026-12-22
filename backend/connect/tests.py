from django.contrib.auth import get_user_model
from accounts.models import Role
from rest_framework.test import APITestCase

from accounts.models import Role, UserRole

from datetime import timedelta

from django.test import SimpleTestCase, override_settings
from django.utils import timezone

from .models import Post, Report, Resource

User = get_user_model()
B = "/api/v1/connect"


class ConnectTests(APITestCase):
    def mk(self, n, role=Role.STUDENT):
        u = User.objects.create_user(n, email=f"{n}@x.com", password="pw12345678")
        UserRole.objects.create(user=u, role=role)
        return u

    def setUp(self):
        from django.core.cache import cache
        cache.clear()  # rate limits and typing state must not leak between tests
        self.a, self.b, self.mod = self.mk("a"), self.mk("b"), self.mk("mod", Role.MODERATOR)
        self.client.force_authenticate(self.a)
        self.c = self.client.post(f"{B}/communities/", {"name": "Python", "description": "py", "category": "Programming"}, format="json").data

    def post_in(self, user, title="Hi"):
        self.client.force_authenticate(user)
        return self.client.post(f"{B}/posts/", {"community": self.c["id"], "title": title, "body": "text", "kind": "question"}, format="json")

    def test_creator_is_member_and_can_post(self):
        self.assertEqual(self.post_in(self.a).status_code, 201)

    def test_must_join_before_posting_or_commenting(self):
        pid = self.post_in(self.a).data["id"]
        self.assertEqual(self.post_in(self.b).status_code, 400)
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.post(f"{B}/comments/", {"post": pid, "body": "hey"}, format="json").status_code, 400)
        self.client.post(f"{B}/communities/{self.c['id']}/join/")
        self.assertEqual(self.client.post(f"{B}/comments/", {"post": pid, "body": "hey"}, format="json").status_code, 201)

    def test_only_author_or_moderator_can_delete_post(self):
        pid = self.post_in(self.a).data["id"]
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.delete(f"{B}/posts/{pid}/").status_code, 403)
        self.client.force_authenticate(self.mod, token={"aal": "aal2"})
        self.assertEqual(self.client.delete(f"{B}/posts/{pid}/").status_code, 204)

    def test_report_queue_is_staff_only_and_hide_works(self):
        pid = self.post_in(self.a).data["id"]
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.post(f"{B}/reports/", {"target_type": "post", "target_id": pid, "reason": "spam"}, format="json").status_code, 201)
        self.assertEqual(self.client.post(f"{B}/reports/", {"target_type": "post", "target_id": pid, "reason": "spam"}, format="json").status_code, 200)
        self.assertEqual(self.client.get(f"{B}/reports/queue/").status_code, 403)
        self.client.force_authenticate(self.mod, token={"aal": "aal2"})
        q = self.client.get(f"{B}/reports/queue/").data["results"]
        self.assertEqual(len(q), 1)
        self.client.post(f"{B}/reports/queue/", {"report_id": q[0]["id"], "hide": True}, format="json")
        self.assertTrue(Post.objects.get(id=pid).is_hidden)
        self.assertEqual(Report.objects.get(id=q[0]["id"]).status, "resolved")

    def test_resource_needs_source_rights_and_moderator_approval(self):
        bad = {"title": "Notes", "url": "http://x.com/a", "source": "me", "i_own_or_may_share": True}
        self.assertEqual(self.client.post(f"{B}/resources/", bad, format="json").status_code, 400)
        no_rights = {"title": "Notes", "url": "https://x.com/a", "source": "me"}
        self.assertEqual(self.client.post(f"{B}/resources/", no_rights, format="json").status_code, 400)
        good = {"title": "OS Notes", "url": "https://x.com/a.pdf", "source": "Made by me", "i_own_or_may_share": True}
        rid = self.client.post(f"{B}/resources/", good, format="json").data["id"]
        self.assertEqual(Resource.objects.get(id=rid).status, "pending")
        self.client.force_authenticate(self.b)  # others can't see it until approved
        self.assertEqual(self.client.get(f"{B}/resources/").data["count"], 0)
        self.assertEqual(self.client.post(f"{B}/resources/{rid}/review/", {"decision": "approved"}, format="json").status_code, 403)
        self.client.force_authenticate(self.mod, token={"aal": "aal2"})
        self.assertEqual(self.client.post(f"{B}/resources/{rid}/review/", {"decision": "approved"}, format="json").status_code, 200)
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.get(f"{B}/resources/").data["count"], 1)


class ReviewTests(APITestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()  # rate limits and typing state must not leak between tests
        self.u = User.objects.create_user("rv", email="rv@x.com", password="pw12345678", first_name="Real Student")
        self.mod = User.objects.create_user("rm", email="rm@x.com", password="pw12345678")
        UserRole.objects.create(user=self.mod, role=Role.MODERATOR)

    def post(self, **kw):
        return self.client.post("/api/v1/reviews/", {"rating": 5, "course": "CSE", "comment": "Really useful for exams.", **kw}, format="json")

    def test_starts_empty_no_invented_reviews_and_public_can_read(self):
        r = self.client.get("/api/v1/reviews/")
        self.assertEqual((r.status_code, r.data), (200, []))

    def test_anonymous_cannot_post(self):
        self.assertEqual(self.post().status_code, 401)

    def test_one_review_per_account_and_validation(self):
        self.client.force_authenticate(self.u)
        self.assertEqual(self.post(rating=9).status_code, 400)
        self.assertEqual(self.post(comment="short").status_code, 400)
        d = self.post().data
        self.assertEqual(d["author"], "Real Student")
        self.assertEqual(self.post().status_code, 409)
        self.client.force_authenticate(None)
        self.assertEqual(len(self.client.get("/api/v1/reviews/").data), 1)

    def test_moderator_can_hide_and_others_cannot(self):
        self.client.force_authenticate(self.u)
        rid = self.post().data["id"]
        self.assertEqual(self.client.post(f"/api/v1/connect/reviews/{rid}/hide/").status_code, 403)
        self.client.force_authenticate(self.mod, token={"aal": "aal2"})
        self.assertEqual(self.client.post(f"/api/v1/connect/reviews/{rid}/hide/").status_code, 200)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/v1/reviews/").data, [])


class CommunityChatTests(APITestCase):
    """DMs, replies, reactions, polls, pins, events, unread counts and invite links."""

    def setUp(self):
        from django.core.cache import cache
        cache.clear()  # rate limits and typing state must not leak between tests
        self.a = User.objects.create_user("ca", email="ca@x.com", password="pw12345678", first_name="Asha")
        self.b = User.objects.create_user("cb", email="cb@x.com", password="pw12345678", first_name="Bilal")
        self.c = User.objects.create_user("cc", email="cc@x.com", password="pw12345678", first_name="Chen")
        self.client.force_authenticate(self.a)
        self.g = self.client.post(f"{B}/communities/", {"name": "DBMS", "category": "CSE", "emoji": "📚"}, format="json").data
        self.url = f"{B}/communities/{self.g['id']}"
        self.assertEqual(self.client.post(f"{self.url}/members/", {"email": "cb@x.com"}, format="json").status_code, 200)

    def send(self, user, **kw):
        self.client.force_authenticate(user)
        return self.client.post(f"{self.url}/messages/", kw, format="json")

    def msgs(self, user):
        self.client.force_authenticate(user)
        return self.client.get(f"{self.url}/messages/").data

    def test_reply_react_delete_and_pin(self):
        first = self.send(self.a, text="Unit 3 notes are in the drive").data["id"]
        second = self.send(self.b, text="Thanks!", reply_to=first).data["id"]
        out = self.msgs(self.a)["results"]
        self.assertEqual(out[1]["reply"]["id"], first)
        self.client.post(f"{self.url}/messages/{first}/react/", {"emoji": "👍"}, format="json")
        self.assertEqual(self.client.post(f"{self.url}/messages/{first}/react/", {"emoji": "💩"}, format="json").status_code, 400)
        self.assertEqual(self.msgs(self.a)["results"][0]["reactions"], [{"emoji": "👍", "count": 1, "mine": True}])
        self.client.post(f"{self.url}/messages/{first}/react/", {"emoji": "👍"}, format="json")  # toggles off
        self.assertEqual(self.msgs(self.a)["results"][0]["reactions"], [])
        self.client.force_authenticate(self.a)
        self.assertEqual(self.client.post(f"{self.url}/pin/", {"message_id": first}, format="json").status_code, 200)
        self.assertEqual(self.msgs(self.b)["pinned"]["id"], first)
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.post(f"{self.url}/pin/", {"message_id": second}, format="json").status_code, 403)
        self.assertEqual(self.client.delete(f"{self.url}/messages/{first}/").status_code, 403)  # not his message, not the owner
        self.assertEqual(self.client.delete(f"{self.url}/messages/{second}/").status_code, 204)
        self.client.force_authenticate(self.a)
        self.assertEqual(self.client.delete(f"{self.url}/messages/{first}/").status_code, 204)
        self.assertIsNone(self.msgs(self.a)["pinned"])

    def test_poll_vote_changes_not_duplicates(self):
        self.client.force_authenticate(self.a)
        self.assertEqual(self.client.post(f"{self.url}/polls/", {"question": "Revision day?", "options": ["Sat"]}, format="json").status_code, 400)
        self.client.post(f"{self.url}/polls/", {"question": "Revision day?", "options": ["Sat", "Sun"]}, format="json")
        mid = self.msgs(self.a)["results"][0]["id"]
        self.client.force_authenticate(self.b)
        self.client.post(f"{self.url}/polls/{mid}/vote/", {"option": 0}, format="json")
        self.client.post(f"{self.url}/polls/{mid}/vote/", {"option": 1}, format="json")
        self.assertEqual(self.client.post(f"{self.url}/polls/{mid}/vote/", {"option": 5}, format="json").status_code, 400)
        poll = self.msgs(self.b)["results"][0]["poll"]
        self.assertEqual((poll["total"], poll["my_vote"], [o["votes"] for o in poll["options"]]), (1, 1, [0, 1]))

    def test_unread_count_and_outsiders_blocked(self):
        self.send(self.a, text="hello")
        self.send(self.a, text="anyone there?")
        self.client.force_authenticate(self.b)
        mine = self.client.get(f"{B}/communities/?mine=1").data["results"]
        self.assertEqual((mine[0]["unread"], mine[0]["last"]["text"]), (2, "anyone there?"))
        self.msgs(self.b)  # opening the chat marks it read
        self.assertEqual(self.client.get(f"{B}/communities/?mine=1").data["results"][0]["unread"], 0)
        self.client.force_authenticate(self.c)
        self.assertEqual(self.client.get(f"{self.url}/messages/").status_code, 403)
        self.assertEqual(self.client.post(f"{self.url}/typing/").status_code, 403)

    def test_direct_message_is_private_and_reused(self):
        self.client.force_authenticate(self.a)
        d1 = self.client.post(f"{B}/communities/dm/", {"email": "cc@x.com"}, format="json").data["id"]
        d2 = self.client.post(f"{B}/communities/dm/", {"email": "cc@x.com"}, format="json").data["id"]
        d3 = self.client.post(f"{B}/communities/dm/", {"identifier": self.c.profile.personal_id}, format="json").data["id"]
        self.assertEqual(d1, d2)
        self.assertEqual(d1, d3)
        self.assertEqual(self.client.post(f"{B}/communities/dm/", {"email": "ca@x.com"}, format="json").status_code, 400)
        self.assertEqual(self.client.post(f"{B}/communities/dm/", {"email": "nobody@x.com"}, format="json").status_code, 404)
        self.client.post(f"{self.url}/members/", {"identifier": self.c.profile.personal_id}, format="json")
        self.assertIn(self.c.id, [member["id"] for member in self.client.get(f"{self.url}/members/").data["results"]])
        row = next(c for c in self.client.get(f"{B}/communities/?mine=1").data["results"] if c["id"] == d1)
        self.assertEqual((row["kind"], row["display_name"]), ("dm", "Chen"))
        self.client.force_authenticate(self.b)  # a third person never sees it in Discover
        self.assertNotIn(d1, [c["id"] for c in self.client.get(f"{B}/communities/").data["results"]])
        self.assertEqual(self.client.post(f"{B}/communities/{d1}/members/", {"email": "cb@x.com"}, format="json").status_code, 403)

    def test_invite_code_events_and_solved(self):
        self.client.force_authenticate(self.a)
        code = self.client.get(f"{B}/communities/?mine=1").data["results"][0]["invite_code"]
        self.assertTrue(code)
        self.client.force_authenticate(self.c)
        self.assertEqual(self.client.post(f"{B}/communities/join-code/", {"code": "nope"}, format="json").status_code, 404)
        self.assertEqual(self.client.post(f"{B}/communities/join-code/", {"code": code}, format="json").status_code, 200)
        soon = (timezone.now() + timedelta(days=1)).isoformat()
        ev = self.client.post(f"{self.url}/events/", {"title": "DBMS revision", "starts_at": soon, "link": "https://meet.jit.si/x"}, format="json")
        self.assertEqual(ev.status_code, 201)
        self.assertEqual(self.client.post(f"{self.url}/events/", {"title": "x", "starts_at": soon, "link": "http://bad"}, format="json").status_code, 400)
        self.client.force_authenticate(self.b)
        self.client.post(f"{self.url}/events/{ev.data['id']}/rsvp/")
        self.assertEqual(self.client.get(f"{self.url}/events/").data["results"][0]["going"], 2)
        pid = self.client.post(f"{B}/posts/", {"community": self.g["id"], "title": "Normal forms?", "body": "Explain 3NF", "kind": "question"}, format="json").data["id"]
        self.assertEqual(self.client.post(f"{B}/posts/{pid}/solve/").data, {"solved": True})
        self.client.force_authenticate(self.c)
        self.assertEqual(self.client.post(f"{B}/posts/{pid}/solve/").status_code, 403)


@override_settings(ENFORCE_PRIVILEGED_MFA=False)
class ChatSafetyTests(APITestCase):
    """Editing, reporting, mentions, older messages, invite reset and e-mail privacy."""

    def setUp(self):
        from django.core.cache import cache
        cache.clear()  # rate limits and typing state must not leak between tests
        self.a = User.objects.create_user("sa", email="sa@x.com", password="pw12345678", first_name="Asha")
        self.b = User.objects.create_user("sb", email="sb@x.com", password="pw12345678", first_name="Bilal")
        self.mod = User.objects.create_user("sm", email="sm@x.com", password="pw12345678", first_name="Mod")
        from accounts.models import UserRole
        UserRole.objects.update_or_create(user=self.mod, defaults={"role": Role.MODERATOR})
        self.client.force_authenticate(self.a)
        self.g = self.client.post(f"{B}/communities/", {"name": "OS", "category": "CSE"}, format="json").data
        self.url = f"{B}/communities/{self.g['id']}"
        self.client.post(f"{self.url}/members/", {"email": "sb@x.com"}, format="json")

    def say(self, user, text):
        self.client.force_authenticate(user)
        return self.client.post(f"{self.url}/messages/", {"text": text}, format="json").data["id"]

    def test_edit_only_own_message(self):
        mid = self.say(self.a, "teh notes")
        self.assertEqual(self.client.patch(f"{self.url}/messages/{mid}/", {"text": "the notes"}, format="json").status_code, 200)
        m = self.client.get(f"{self.url}/messages/").data["results"][0]
        self.assertEqual((m["text"], m["edited"]), ("the notes", True))
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.patch(f"{self.url}/messages/{mid}/", {"text": "hacked"}, format="json").status_code, 403)

    def test_report_message_and_moderator_resolves_by_deleting(self):
        mid = self.say(self.a, "buy cheap followers now")
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.post(f"{self.url}/messages/{mid}/report/", {"reason": "nonsense"}, format="json").status_code, 400)
        self.assertEqual(self.client.post(f"{self.url}/messages/{mid}/report/", {"reason": "spam"}, format="json").status_code, 201)
        self.assertEqual(self.client.post(f"{self.url}/messages/{mid}/report/", {"reason": "spam"}, format="json").status_code, 200)  # no duplicate
        self.assertEqual(self.client.get(f"{B}/message-reports/").status_code, 403)  # students cannot read the queue
        self.client.force_authenticate(self.mod)
        resp = self.client.get(f"{B}/message-reports/")
        self.assertEqual(resp.status_code, 200, resp.data)
        q = resp.data["results"]
        self.assertEqual((len(q), q[0]["text"], q[0]["sender"]), (1, "buy cheap followers now", "Asha"))
        self.assertEqual(self.client.post(f"{B}/message-reports/", {"report_id": q[0]["id"], "delete": True}, format="json").status_code, 200)
        self.client.force_authenticate(self.a)
        self.assertEqual(self.client.get(f"{self.url}/messages/").data["results"], [])
        self.client.force_authenticate(self.mod)
        self.assertEqual(self.client.get(f"{B}/message-reports/").data["results"], [])

    def test_mention_flag_and_load_older(self):
        self.say(self.a, "hey @Bilal can you share unit 2?")
        for i in range(25):
            self.say(self.a, f"filler {i}")
        self.client.force_authenticate(self.b)
        row = self.client.get(f"{B}/communities/?mine=1").data["results"][0]
        self.assertTrue(row["mention"] and row["unread"] == 26)
        page = self.client.get(f"{self.url}/messages/?limit=20").data
        self.assertEqual((len(page["results"]), page["has_more"]), (20, True))
        self.assertEqual(len(self.client.get(f"{self.url}/messages/?limit=100").data["results"]), 26)

    def test_invite_reset_and_neutral_member_lookup(self):
        self.client.force_authenticate(self.a)
        old = self.client.get(f"{B}/communities/?mine=1").data["results"][0]["invite_code"]
        new = self.client.post(f"{self.url}/invite/").data["invite_code"]
        self.assertNotEqual(old, new)
        self.assertEqual(self.client.post(f"{B}/communities/join-code/", {"code": old}, format="json").status_code, 404)
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.post(f"{self.url}/invite/").status_code, 403)
        self.client.force_authenticate(self.a)
        hit = self.client.post(f"{self.url}/members/", {"email": "sm@x.com"}, format="json")
        miss = self.client.post(f"{self.url}/members/", {"email": "ghost@x.com"}, format="json")
        self.assertEqual((hit.status_code, hit.data), (miss.status_code, miss.data))  # identical answer either way
        from django.core.cache import cache
        for _ in range(25):
            r = self.client.post(f"{self.url}/members/", {"email": "x@x.com"}, format="json")
        self.assertEqual(r.status_code, 429)
        cache.clear()


class ChatFilesAndVoiceTests(APITestCase):
    """Files live in private storage (not the database) and voice notes are validated."""

    def setUp(self):
        from django.core.cache import cache
        cache.clear()  # rate limits and typing state must not leak between tests
        import shutil, tempfile
        self.tmp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.tmp, True)
        from django.core.files.storage import FileSystemStorage, storages
        storages._storages["private"] = FileSystemStorage(location=self.tmp)
        self.addCleanup(storages._storages.pop, "private", None)
        self.a = User.objects.create_user("fa", email="fa@x.com", password="pw12345678", first_name="Asha")
        self.b = User.objects.create_user("fb", email="fb@x.com", password="pw12345678", first_name="Bilal")
        self.c = User.objects.create_user("fc", email="fc@x.com", password="pw12345678", first_name="Chen")
        self.client.force_authenticate(self.a)
        g = self.client.post(f"{B}/communities/", {"name": "Files", "category": "CSE"}, format="json").data
        self.url = f"{B}/communities/{g['id']}"
        self.client.post(f"{self.url}/members/", {"email": "fb@x.com"}, format="json")

    def up(self, name, data, **extra):
        from django.core.files.uploadedfile import SimpleUploadedFile
        return self.client.post(f"{self.url}/messages/", {"text": "", "file": SimpleUploadedFile(name, data), **extra}, format="multipart")

    def test_file_bytes_go_to_private_storage_and_download_is_members_only(self):
        import os
        r = self.up("notes.txt", b"unit 3 normalization notes")
        self.assertEqual(r.status_code, 201)
        msg = self.client.get(f"{self.url}/messages/").data["results"][0]
        stored = [os.path.join(d, f) for d, _, fs in os.walk(self.tmp) for f in fs]
        self.assertEqual(len(stored), 1)
        self.assertEqual(open(stored[0], "rb").read(), b"unit 3 normalization notes")
        from storage import docstore
        self.assertNotIn("b64", docstore.get_one(0, "chatfile", msg["file"]["id"])["data"])  # bytes are not in the database
        got = self.client.get(f"{self.url}/files/{msg['file']['id']}/")
        self.assertEqual((got.status_code, b"".join(got.streaming_content) if got.streaming else got.content), (200, b"unit 3 normalization notes"))
        self.client.force_authenticate(self.c)
        self.assertEqual(self.client.get(f"{self.url}/files/{msg['file']['id']}/").status_code, 403)
        self.client.force_authenticate(self.a)
        self.assertEqual(self.client.delete(f"{self.url}/messages/{msg['id']}/").status_code, 204)
        self.assertEqual([f for _, _, fs in os.walk(self.tmp) for f in fs], [])  # deleting the message deletes the file

    def test_voice_note_accepts_real_audio_only(self):
        ok = self.up("rec.webm", b"\x1aE\xdf\xa3" + b"\x00" * 200, kind="voice", duration="42")
        self.assertEqual(ok.status_code, 201)
        m = self.client.get(f"{self.url}/messages/").data["results"][0]
        self.assertEqual((m["kind"], m["duration"], m["file"]["content_type"]), ("voice", 42, "audio/webm"))
        self.assertEqual(self.up("rec.webm", b"not audio at all", kind="voice").status_code, 400)  # right name, wrong bytes
        self.assertEqual(self.up("evil.exe", b"MZ" + b"\x00" * 50, kind="voice").status_code, 400)
        self.assertEqual(self.client.post(f"{self.url}/messages/", {"kind": "voice", "text": "hi"}, format="json").status_code, 400)
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.get(f"{B}/communities/?mine=1").data["results"][0]["last"]["text"], "🎤 Voice note")

    def test_older_database_files_still_download(self):
        import base64
        from storage import docstore
        fid = docstore.put(0, "chatfile", {"name": "old.txt", "content_type": "text/plain", "size": 3, "b64": base64.b64encode(b"old").decode()}, key=f"c{self.url.rsplit('/', 1)[1]}")
        r = self.client.get(f"{self.url}/files/{fid}/")
        self.assertEqual((r.status_code, r.content), (200, b"old"))


class CoModsPhotoPushTests(APITestCase):
    """Group moderators, group pictures, per-chat mute and closed-tab push alerts."""

    def setUp(self):
        from django.core.cache import cache
        cache.clear()  # rate limits and typing state must not leak between tests
        import shutil, tempfile
        from django.core.files.storage import FileSystemStorage, storages
        self.tmp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.tmp, True)
        storages._storages["private"] = FileSystemStorage(location=self.tmp)
        self.addCleanup(storages._storages.pop, "private", None)
        self.o = User.objects.create_user("po", email="po@x.com", password="pw12345678", first_name="Owner")
        self.m = User.objects.create_user("pm", email="pm@x.com", password="pw12345678", first_name="Maya")
        self.s = User.objects.create_user("ps", email="ps@x.com", password="pw12345678", first_name="Sam")
        self.client.force_authenticate(self.o)
        g = self.client.post(f"{B}/communities/", {"name": "Algo", "category": "DSA"}, format="json").data
        self.gid, self.url = g["id"], f"{B}/communities/{g['id']}"
        for e in ("pm@x.com", "ps@x.com"):
            self.client.post(f"{self.url}/members/", {"email": e}, format="json")

    def row(self, user):
        self.client.force_authenticate(user)
        return next(c for c in self.client.get(f"{B}/communities/?mine=1").data["results"] if c["id"] == self.gid)

    def test_owner_picks_moderator_who_can_pin_delete_remove(self):
        self.assertFalse(self.row(self.m)["can_manage"])
        self.client.force_authenticate(self.m)
        self.assertEqual(self.client.post(f"{self.url}/members/role/", {"user": self.s.id, "mod": True}, format="json").status_code, 403)  # only the owner picks
        self.client.force_authenticate(self.o)
        self.assertEqual(self.client.post(f"{self.url}/members/role/", {"user": self.o.id, "mod": True}, format="json").status_code, 400)
        self.assertEqual(self.client.post(f"{self.url}/members/role/", {"user": self.m.id, "mod": True}, format="json").data, {"is_mod": True})
        self.assertTrue(self.row(self.m)["can_manage"])
        self.client.force_authenticate(self.s)
        mid = self.client.post(f"{self.url}/messages/", {"text": "rude message"}, format="json").data["id"]
        self.client.force_authenticate(self.m)
        self.assertEqual(self.client.post(f"{self.url}/pin/", {"message_id": mid}, format="json").status_code, 200)
        self.assertEqual(self.client.delete(f"{self.url}/messages/{mid}/").status_code, 204)
        self.assertEqual(self.client.delete(f"{self.url}/members/?user={self.s.id}").status_code, 204)  # can remove a regular member
        self.assertEqual(self.client.delete(f"{self.url}/members/?user={self.o.id}").status_code, 400)  # never the owner
        members = {x["name"]: x for x in self.client.get(f"{self.url}/members/").data["results"]}
        self.assertTrue(members["Maya"]["is_mod"])
        self.client.force_authenticate(self.o)
        self.client.post(f"{self.url}/members/role/", {"user": self.m.id, "mod": False}, format="json")
        self.assertFalse(self.row(self.m)["can_manage"])

    def test_group_photo_is_validated_resized_and_manager_only(self):
        from io import BytesIO
        from PIL import Image
        from django.core.files.uploadedfile import SimpleUploadedFile
        buf = BytesIO(); Image.new("RGB", (900, 400), "teal").save(buf, "PNG")
        good = lambda: SimpleUploadedFile("p.png", buf.getvalue(), content_type="image/png")
        self.client.force_authenticate(self.s)
        self.assertEqual(self.client.post(f"{self.url}/photo/", {"photo": good()}, format="multipart").status_code, 403)
        self.client.force_authenticate(self.o)
        self.assertEqual(self.client.post(f"{self.url}/photo/", {"photo": SimpleUploadedFile("x.png", b"not an image")}, format="multipart").status_code, 400)
        self.assertEqual(self.client.post(f"{self.url}/photo/", {"photo": good()}, format="multipart").status_code, 201)
        row = self.row(self.o)
        self.assertEqual((row["has_photo"], row["photo_v"]), (True, 1))
        self.client.force_authenticate(self.s)
        got = self.client.get(f"{self.url}/photo/")
        self.assertEqual((got.status_code, got["Content-Type"]), (200, "image/jpeg"))
        self.assertEqual(Image.open(BytesIO(got.content)).size, (256, 256))
        self.client.force_authenticate(self.o)
        self.assertEqual(self.client.delete(f"{self.url}/photo/").status_code, 204)
        self.assertEqual(self.client.get(f"{self.url}/photo/").status_code, 404)
        self.assertFalse(self.row(self.o)["has_photo"])

    def test_mute_flag(self):
        self.client.force_authenticate(self.m)
        self.client.post(f"{self.url}/mute/", {"muted": True}, format="json")
        self.assertTrue(self.row(self.m)["muted"])
        self.assertFalse(self.row(self.s)["muted"])

    def test_push_only_reaches_offline_unmuted_members(self):
        from unittest import mock
        from django.test import override_settings
        from connect.models import Presence
        from connect.management.commands.generate_vapid import Command  # noqa: F401  (command imports cleanly)
        with override_settings(VAPID_PUBLIC_KEY="BPUB", VAPID_PRIVATE_KEY="PRIV", PUSH_INLINE=True):
            self.assertEqual(self.client.get(f"{B}/push/key/").data, {"enabled": True, "key": "BPUB"})
            for u, n in ((self.m, "maya"), (self.s, "sam"), (self.o, "owner")):
                self.client.force_authenticate(u)
                r = self.client.post(f"{B}/push/subscription/", {"endpoint": f"https://push.example/{n}", "keys": {"p256dh": "k", "auth": "a"}}, format="json")
                self.assertEqual(r.status_code, 201)
            self.assertEqual(self.client.post(f"{B}/push/subscription/", {"endpoint": "http://insecure", "keys": {"p256dh": "k", "auth": "a"}}, format="json").status_code, 400)
            Presence.objects.update_or_create(user=self.s, defaults={"seen_at": timezone.now()})  # Sam is in the app right now
            self.client.force_authenticate(self.s); self.client.post(f"{self.url}/mute/", {"muted": True}, format="json")  # and muted too
            self.client.force_authenticate(self.m); self.client.post(f"{self.url}/mute/", {"muted": False}, format="json")
            sent = []
            with mock.patch("connect.push.webpush", side_effect=lambda info, **kw: sent.append((info["endpoint"], kw["data"]))):
                self.client.force_authenticate(self.o)
                self.client.post(f"{self.url}/messages/", {"text": "revision at 6"}, format="json")
            self.assertEqual([e for e, _ in sent], ["https://push.example/maya"])  # not the sender, not online/muted Sam
            self.assertIn("Owner: revision at 6", sent[0][1])
            # a browser that unsubscribed (HTTP 410) is forgotten
            from connect.push import WebPushException
            from connect.models import PushSubscription
            gone = WebPushException("gone", response=mock.Mock(status_code=410))
            with mock.patch("connect.push.webpush", side_effect=gone):
                self.client.post(f"{self.url}/messages/", {"text": "again"}, format="json")
            self.assertFalse(PushSubscription.objects.filter(endpoint="https://push.example/maya").exists())
        self.assertEqual(self.client.get(f"{B}/push/key/").data, {"enabled": False, "key": ""})  # off without keys
        self.assertEqual(self.client.post(f"{B}/push/subscription/", {"endpoint": "https://x", "keys": {"p256dh": "k", "auth": "a"}}, format="json").status_code, 503)

    def test_generated_vapid_keys_work_with_the_push_library(self):
        from io import StringIO
        from django.core.management import call_command
        from py_vapid import Vapid
        out = StringIO(); call_command("generate_vapid", stdout=out)
        keys = dict(line.split("=", 1) for line in out.getvalue().strip().splitlines())
        v = Vapid.from_string(keys["VAPID_PRIVATE_KEY"])
        headers = v.sign({"sub": "mailto:a@b.com", "aud": "https://push.example"})
        self.assertIn("Authorization", headers)


class PushRetryTests(SimpleTestCase):
    """Temporary push failures are retried; permanent ones are not."""

    def run_delivery(self, statuses):
        from types import SimpleNamespace
        from unittest import mock
        from connect import push
        calls = []

        def fake(info, **kw):
            calls.append(1)
            code = statuses[len(calls) - 1] if len(calls) <= len(statuses) else None
            if code:
                raise push.WebPushException("x", response=SimpleNamespace(status_code=code, text="", headers={}))

        with override_settings(VAPID_PRIVATE_KEY="p", VAPID_CLAIMS_SUB="mailto:a@b.co", PUSH_RETRY_SECONDS=0), mock.patch("connect.push.webpush", fake):
            push._deliver([(1, "https://e.example/1", "k", "a")], {"title": "t"}, close=False)
        return len(calls)

    def test_a_temporary_failure_is_retried_until_it_works(self):
        self.assertEqual(self.run_delivery([503, 429]), 3)

    def test_it_gives_up_after_three_tries(self):
        self.assertEqual(self.run_delivery([503, 503, 503, 503]), 3)

    def test_a_rejected_push_is_not_retried(self):
        self.assertEqual(self.run_delivery([400]), 1)
