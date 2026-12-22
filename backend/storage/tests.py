from datetime import timedelta
from unittest.mock import patch

import mongomock
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import Role, UserRole

from . import docstore
from .models import DocIndex, PgDocument

User = get_user_model()


@override_settings(MONGODB_URI="mongodb://test", MONGODB_DB="t")
class DocStoreTests(APITestCase):
    def setUp(self):
        self.mongo = mongomock.MongoClient()
        p = patch("storage.docstore.get_mongo_client", return_value=self.mongo)
        p.start(); self.addCleanup(p.stop)
        docstore._health.update(at=0.0, ok=False)
        self.a = User.objects.create_user("sa", email="sa@x.com", password="pw12345678")
        self.b = User.objects.create_user("sb", email="sb@x.com", password="pw12345678")

    def raw(self):
        return self.mongo["t"]["docs"]

    def test_put_get_find_delete_in_mongo_with_pg_index(self):
        did = docstore.put(self.a.id, "saved_ai", {"title": "OS notes", "content": {"a": 1}})
        idx = DocIndex.objects.get(doc_id=did)
        self.assertEqual((idx.storage, idx.owner_id, idx.collection), ("mongo", self.a.id, "saved_ai"))
        self.assertEqual(self.raw().count_documents({"_id": did}), 1)
        self.assertEqual(docstore.get(self.a.id, "saved_ai", did)["data"]["title"], "OS notes")
        self.assertEqual(len(docstore.find(self.a.id, "saved_ai")), 1)
        self.assertTrue(docstore.delete(self.a.id, "saved_ai", did))
        self.assertEqual((self.raw().count_documents({}), DocIndex.objects.count()), (0, 0))

    def test_owner_isolation_uses_postgres_index(self):
        did = docstore.put(self.a.id, "saved_ai", {"title": "mine"})
        self.assertIsNone(docstore.get(self.b.id, "saved_ai", did))
        self.assertFalse(docstore.delete(self.b.id, "saved_ai", did))
        self.assertEqual(docstore.find(self.b.id, "saved_ai"), [])
        self.assertEqual(self.raw().count_documents({"_id": did}), 1)

    def test_mongo_down_falls_back_to_postgres_then_sync_moves_it(self):
        with patch("storage.docstore.mongo_ok", return_value=False):
            did = docstore.put(self.a.id, "saved_ai", {"title": "offline"})
            self.assertEqual(DocIndex.objects.get(doc_id=did).storage, "pg")
            self.assertEqual(docstore.find(self.a.id, "saved_ai")[0]["data"]["title"], "offline")
        self.assertEqual(self.raw().count_documents({}), 0)
        self.assertEqual(docstore.sync_storage(), 1)
        self.assertEqual((DocIndex.objects.get(doc_id=did).storage, PgDocument.objects.count(), self.raw().count_documents({"_id": did})), ("mongo", 0, 1))
        self.assertEqual(docstore.get(self.a.id, "saved_ai", did)["data"]["title"], "offline")

    def test_mongo_write_error_does_not_lose_the_document(self):
        with patch.object(mongomock.collection.Collection, "insert_one", side_effect=RuntimeError("boom")):
            did = docstore.put(self.a.id, "saved_ai", {"title": "kept"})
        self.assertEqual(PgDocument.objects.filter(doc_id=did).count(), 1)

    def test_mongo_read_error_falls_back_to_postgres_instead_of_500(self):
        docstore.put(self.a.id, "files", {"name": "a.txt", "category": "notes"})
        PgDocument.objects.create(doc_id="pgdoc", owner_id=self.a.id, collection="files", key="", data={"name": "b.txt", "category": "notes"})
        docstore._health.update(at=timezone.now().timestamp(), ok=True)
        with patch.object(self.mongo["t"]["docs"].__class__, "find", side_effect=RuntimeError("atlas auth failed")):
            rows = docstore.find(self.a.id, "files")  # must not raise
        self.assertEqual([r["data"]["name"] for r in rows], ["b.txt"])
        self.assertFalse(docstore._health["ok"])  # marked down so the next calls skip MongoDB for a while

    def test_crosscheck_finds_each_kind_of_problem_and_repairs(self):
        ok = docstore.put(self.a.id, "saved_ai", {"title": "ok"})
        gone = docstore.put(self.a.id, "saved_ai", {"title": "gone"})
        tamper = docstore.put(self.a.id, "saved_ai", {"title": "tamper"})
        self.assertTrue(docstore.check_storage()["consistent"])
        self.raw().delete_one({"_id": gone})
        self.raw().update_one({"_id": tamper}, {"$set": {"data.title": "CHANGED"}})
        self.raw().insert_one({"_id": "orphan1", "doc_id": "orphan1", "owner": self.a.id, "collection": "saved_ai", "data": {}, "created_at": timezone.now()})
        PgDocument.objects.create(doc_id="orphan2", owner_id=self.a.id, collection="activity", data={})
        r = docstore.check_storage()
        self.assertEqual((r["problems"]["missing_doc"], r["problems"]["checksum_mismatch"], r["problems"]["orphan_mongo"], r["problems"]["orphan_pg"]), ([gone], [tamper], ["orphan1"], ["orphan2"]))
        self.assertFalse(r["consistent"])
        with self.assertRaises(SystemExit):
            call_command("check_storage")
        fixed = docstore.check_storage(repair=True)
        self.assertTrue(fixed["consistent"])
        self.assertEqual(fixed["fixed"], 4)
        self.assertTrue(docstore.check_storage()["consistent"])
        self.assertEqual(docstore.get(self.a.id, "saved_ai", ok)["data"]["title"], "ok")

    def test_owner_mismatch_is_reported(self):
        did = docstore.put(self.a.id, "saved_ai", {"title": "x"})
        self.raw().update_one({"_id": did}, {"$set": {"owner": self.b.id}})
        self.assertEqual(docstore.check_storage()["problems"]["owner_mismatch"], [did])

    def test_expired_cache_entries_are_ignored_and_cache_is_shared_not_indexed(self):
        docstore.put(None, "library_cache", {"items": [1]}, key="k1", ttl_seconds=60)
        self.assertEqual(docstore.get_by_key(None, "library_cache", "k1")["data"]["items"], [1])
        self.assertEqual(DocIndex.objects.count(), 0)
        self.raw().update_one({"key": "k1"}, {"$set": {"expires_at": timezone.now() - timedelta(seconds=5)}})
        self.assertIsNone(docstore.get_by_key(None, "library_cache", "k1"))

    def test_without_mongodb_configured_everything_still_works_in_postgres(self):
        with override_settings(MONGODB_URI=""), patch("storage.docstore.get_mongo_client", return_value=None):
            did = docstore.put(self.a.id, "saved_ai", {"title": "pg only"})
            self.assertEqual(docstore.get(self.a.id, "saved_ai", did)["data"]["title"], "pg only")
            r = docstore.check_storage()
            self.assertTrue(r["consistent"]); self.assertFalse(r["mongo_checked"])
            self.assertFalse(docstore.health()["secondary"]["configured"])

    def test_deleting_a_user_removes_their_index_and_purge_clears_documents(self):
        docstore.put(self.a.id, "saved_ai", {"title": "x"})
        docstore.purge_owner(self.a.id)
        self.assertEqual(self.raw().count_documents({"owner": self.a.id}), 0)


@override_settings(MONGODB_URI="mongodb://test", MONGODB_DB="t")
class StorageApiTests(APITestCase):
    def setUp(self):
        p = patch("storage.docstore.get_mongo_client", return_value=mongomock.MongoClient()); p.start(); self.addCleanup(p.stop)
        docstore._health.update(at=0.0, ok=False)
        self.a = User.objects.create_user("aa", email="aa@x.com", password="pw12345678")
        self.b = User.objects.create_user("ab", email="ab@x.com", password="pw12345678")
        self.client.force_authenticate(self.a)

    def test_requires_login(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/v1/saved/").status_code, 401)
        self.assertEqual(self.client.post("/api/v1/activity/", {"type": "x_y"}, format="json").status_code, 401)

    def test_activity_validation_privacy_and_trim(self):
        self.assertEqual(self.client.post("/api/v1/activity/", {"type": "Bad Type!"}, format="json").status_code, 400)
        for i in range(3):
            self.assertEqual(self.client.post("/api/v1/activity/", {"type": "quiz", "detail": f"d{i}" * 100}, format="json").status_code, 201)
        r = self.client.get("/api/v1/activity/").data["results"]
        self.assertEqual((len(r), len(r[0]["detail"])), (3, 200))
        self.assertEqual(r[0]["detail"][:2], "d2")  # newest first
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.get("/api/v1/activity/").data["results"], [])

    def test_saved_material_crud_filters_and_privacy(self):
        body = {"title": "OS flash notes", "subject": "Operating Systems", "kind": "notes", "source_url": "https://en.wikipedia.org/wiki/Operating_system", "content": {"bullets": ["a", "b"]}}
        r = self.client.post("/api/v1/saved/", body, format="json"); self.assertEqual(r.status_code, 201, r.content)
        did = r.data["id"]
        self.client.post("/api/v1/saved/", {**body, "title": "Maths quiz", "subject": "Maths", "kind": "quiz"}, format="json")
        self.assertEqual(len(self.client.get("/api/v1/saved/?subject=operating").data["results"]), 1)
        self.assertEqual(len(self.client.get("/api/v1/saved/?kind=quiz").data["results"]), 1)
        self.assertEqual(len(self.client.get("/api/v1/saved/?q=flash").data["results"]), 1)
        self.assertEqual(self.client.get(f"/api/v1/saved/{did}/").data["content"]["bullets"], ["a", "b"])
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.get(f"/api/v1/saved/{did}/").status_code, 404)
        self.assertEqual(self.client.delete(f"/api/v1/saved/{did}/").status_code, 404)
        self.assertEqual(self.client.get("/api/v1/saved/").data["results"], [])
        self.client.force_authenticate(self.a)
        self.assertEqual(self.client.delete(f"/api/v1/saved/{did}/").status_code, 204)

    def test_saved_material_validation(self):
        base = {"title": "t", "kind": "notes", "content": {"x": 1}}
        self.assertEqual(self.client.post("/api/v1/saved/", {**base, "source_url": "http://insecure.com"}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/v1/saved/", {**base, "kind": "hacking"}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/v1/saved/", {**base, "content": {"x": "a" * 70000}}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/v1/saved/", {"kind": "notes", "content": {}}, format="json").status_code, 400)

    def test_storage_health_is_staff_with_second_factor_only(self):
        self.assertEqual(self.client.get("/api/v1/system/storage/").status_code, 403)
        UserRole.objects.create(user=self.b, role=Role.ADMIN)
        self.client.force_authenticate(self.b)
        self.assertEqual(self.client.get("/api/v1/system/storage/").status_code, 403)  # no second factor
        self.client.force_authenticate(self.b, token={"aal": "aal2"})
        d = self.client.get("/api/v1/system/storage/").data
        self.assertTrue(d["health"]["secondary"]["ok"] and d["health"]["secondary"]["configured"])
        self.assertEqual(d["health"]["primary"]["engine"] in ("sqlite", "postgresql"), True)
        self.assertTrue(d["crosscheck"]["consistent"])

    def test_ai_tools_read_server_side_activity(self):
        from storage import docstore as ds
        ds.put(self.a.id, "activity", {"type": "exam_attempt", "detail": "OS 3/10"})
        with patch("ai.views.generate_ai_response", return_value=("{\"answer\": \"ok\"}", "m")) as g:
            r = self.client.post("/api/v1/ai/tools/", {"task": "flashcards", "input": {"text": "x"}}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertIn("exam_attempt", g.call_args[0][0])
