"""Two-database storage split.

PRIMARY  PostgreSQL: users, roles, academics, projects, communities... plus `DocIndex` (ownership + checksums).
SECONDARY MongoDB:   flexible JSON documents: saved AI material, activity events, library cache.

Every operation is owner-scoped. If MongoDB is not configured or is down, documents are written to PostgreSQL
(`PgDocument`) so nothing is lost, and `sync_storage` moves them across later. `check_storage` cross-checks both.
"""
import hashlib
import json
import logging
import time
import uuid
from datetime import timedelta, timezone as dt_timezone

from django.conf import settings
from django.utils import timezone

from .models import DocIndex, PgDocument

log = logging.getLogger(__name__)
INDEXED = {"saved_ai", "activity"}  # durable user data: tracked in PostgreSQL. Cache is disposable and not indexed.
_client = None
_health = {"at": 0.0, "ok": False}


def checksum(data) -> str:
    return hashlib.sha256(json.dumps(data, sort_keys=True, separators=(",", ":"), default=str).encode()).hexdigest()


def get_mongo_client():
    """Replaced in tests. Returns None when MongoDB is not configured."""
    global _client
    if not settings.MONGODB_URI:
        return None
    if _client is None:
        from pymongo import MongoClient
        _client = MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=2000, tz_aware=True)
    return _client


def mongo_ok(force=False) -> bool:
    now = time.time()
    if not force and now - _health["at"] < 20:
        return _health["ok"]
    ok = False
    try:
        c = get_mongo_client()
        if c is not None:
            c.admin.command("ping")
            ok = True
    except Exception as exc:  # noqa: BLE001 - any driver error means "unavailable"
        log.warning("MongoDB unavailable: %s", exc)
    _health.update(at=now, ok=ok)
    return ok


def _mongo():
    return get_mongo_client()[settings.MONGODB_DB]["docs"]


def ensure_indexes():
    c = _mongo()
    c.create_index([("owner", 1), ("collection", 1), ("created_at", -1)])
    c.create_index([("collection", 1), ("owner", 1), ("key", 1)], sparse=True)
    c.create_index("expires_at", expireAfterSeconds=0)  # MongoDB removes expired cache documents itself


def _aware(dt):
    """MongoDB may hand back naive UTC datetimes depending on driver settings; always compare timezone-aware."""
    return timezone.make_aware(dt, dt_timezone.utc) if dt is not None and timezone.is_naive(dt) else dt


def _shape(row: dict) -> dict:
    return {"id": row["doc_id"], "data": row["data"], "key": row.get("key", ""), "created_at": row["created_at"]}


def _owner(owner) -> int:
    return int(owner) if owner else 0


def put(owner, collection: str, data: dict, key: str = "", ttl_seconds: int = 0) -> str:
    oid, doc_id, now = _owner(owner), uuid.uuid4().hex, timezone.now()
    expires = now + timedelta(seconds=ttl_seconds) if ttl_seconds else None
    where = "pg"
    if mongo_ok():
        try:
            doc = {"_id": doc_id, "doc_id": doc_id, "owner": oid, "collection": collection, "key": key, "data": data, "created_at": now}
            if expires:
                doc["expires_at"] = expires
            _mongo().insert_one(doc)
            where = "mongo"
        except Exception as exc:  # noqa: BLE001
            log.warning("Mongo write failed, using PostgreSQL fallback: %s", exc)
            _health.update(at=time.time(), ok=False)
    if where == "pg":
        PgDocument.objects.create(doc_id=doc_id, owner_id=oid, collection=collection, key=key, data=data, expires_at=expires)
    if collection in INDEXED:
        try:
            DocIndex.objects.create(doc_id=doc_id, owner_id=oid or None, collection=collection, storage=where, checksum=checksum(data))
        except Exception:
            _delete_raw(doc_id, where)  # never leave an un-indexed document behind
            raise
    return doc_id


def _delete_raw(doc_id: str, where: str):
    if where == "mongo" and get_mongo_client() is not None:
        _mongo().delete_one({"_id": doc_id})
    else:
        PgDocument.objects.filter(doc_id=doc_id).delete()


def _rows(owner, collection, match=None, key=None, limit=50):
    """Documents from both homes, newest first. Expired cache entries are skipped."""
    oid, now, out = _owner(owner), timezone.now(), []
    if get_mongo_client() is not None and mongo_ok():
        q = {"owner": oid, "collection": collection}
        if key:
            q["key"] = key
        light = {"data.b64": 0} if collection in ("files", "chatfile") else None
        for r in _mongo().find(q, light).sort("created_at", -1).limit(limit):
            r["created_at"], exp = _aware(r.get("created_at")), _aware(r.get("expires_at"))
            if not exp or exp > now:
                r["_sort_seq"] = str(r["_id"])
                out.append(r)
    qs = PgDocument.objects.filter(owner_id=oid, collection=collection)
    if key:
        qs = qs.filter(key=key)
    for r in qs.order_by("-created_at")[:limit]:
        if not r.expires_at or r.expires_at > now:
            out.append({"doc_id": r.doc_id, "data": r.data, "key": r.key, "created_at": r.created_at, "_sort_seq": f"{r.pk:020d}"})
    out.sort(key=lambda r: (r["created_at"], r["_sort_seq"]), reverse=True)
    rows = [_shape(r) for r in out[:limit]]
    if match:
        rows = [r for r in rows if all(r["data"].get(k) == v for k, v in match.items())]
    return rows


def find(owner, collection, limit=50, match=None, key=None):
    rows = _rows(owner, collection, match=match, key=key, limit=limit if not match else 500)
    return rows[:limit]


def get_one(owner, collection, doc_id):
    """Direct lookup of one document (no scanning). Used for large file documents."""
    oid = _owner(owner)
    if get_mongo_client() is not None and mongo_ok():
        r = _mongo().find_one({"_id": doc_id, "owner": oid, "collection": collection})
        if r:
            r["created_at"] = _aware(r.get("created_at"))
            return _shape(r)
    r = PgDocument.objects.filter(doc_id=doc_id, owner_id=oid, collection=collection).first()
    return _shape({"doc_id": r.doc_id, "data": r.data, "key": r.key, "created_at": r.created_at}) if r else None


def get(owner, collection, doc_id):
    if collection in INDEXED and not DocIndex.objects.filter(doc_id=doc_id, owner_id=_owner(owner) or None, collection=collection).exists():
        return None  # authorisation comes from the PostgreSQL index, not from the document store
    for r in _rows(owner, collection, limit=500):
        if r["id"] == doc_id:
            return r
    return None


def update(owner, collection, doc_id, data: dict) -> bool:
    """Replace the data of one existing, non-indexed document (used for edited chat messages)."""
    oid, done = _owner(owner), False
    if get_mongo_client() is not None and mongo_ok():
        done = _mongo().update_one({"_id": doc_id, "owner": oid, "collection": collection}, {"$set": {"data": data}}).matched_count > 0
    return PgDocument.objects.filter(doc_id=doc_id, owner_id=oid, collection=collection).update(data=data) > 0 or done


def get_by_key(owner, collection, key):
    rows = _rows(owner, collection, key=key, limit=1)
    return rows[0] if rows else None


def delete(owner, collection, doc_id) -> bool:
    if collection in INDEXED:
        idx = DocIndex.objects.filter(doc_id=doc_id, owner_id=_owner(owner) or None, collection=collection).first()
        if not idx:
            return False
        _delete_raw(idx.doc_id, idx.storage)
        idx.delete()
        return True
    if get_mongo_client() is not None and mongo_ok():
        _mongo().delete_one({"_id": doc_id, "owner": _owner(owner), "collection": collection})
    PgDocument.objects.filter(doc_id=doc_id, owner_id=_owner(owner), collection=collection).delete()
    return True


def trim(owner, collection, keep: int):
    """Keep only the newest `keep` documents for this owner/collection."""
    rows = _rows(owner, collection, limit=keep + 200)
    for r in rows[keep:]:
        delete(owner, collection, r["id"])


def purge_owner(owner_id: int):
    if get_mongo_client() is not None and mongo_ok():
        _mongo().delete_many({"owner": int(owner_id)})
    PgDocument.objects.filter(owner_id=owner_id).delete()


def health() -> dict:
    from django.db import connection
    primary = {"engine": connection.vendor, "ok": True}
    try:
        connection.ensure_connection()
    except Exception as exc:  # noqa: BLE001
        primary.update(ok=False, error=str(exc)[:120])
    configured = bool(settings.MONGODB_URI)
    return {"primary": primary, "secondary": {"engine": "mongodb", "configured": configured, "ok": mongo_ok(force=True) if configured else False}}


def check_storage(repair: bool = False) -> dict:
    """Cross-check PostgreSQL's index against what is really stored. Returns problems found (and fixed if repair)."""
    problems = {"missing_doc": [], "checksum_mismatch": [], "owner_mismatch": [], "orphan_mongo": [], "orphan_pg": []}
    fixed = 0
    mongo_up = get_mongo_client() is not None and mongo_ok(force=True)
    indexed = {i.doc_id: i for i in DocIndex.objects.all()}
    for doc_id, idx in indexed.items():
        if idx.storage == "mongo":
            if not mongo_up:
                continue  # cannot judge while MongoDB is unreachable
            doc = _mongo().find_one({"_id": doc_id})
            data, owner = (doc.get("data"), doc.get("owner")) if doc else (None, None)
        else:
            row = PgDocument.objects.filter(doc_id=doc_id).first()
            doc, data, owner = row, (row.data if row else None), (row.owner_id if row else None)
        if not doc:
            problems["missing_doc"].append(doc_id)
            if repair:
                idx.delete(); fixed += 1
        elif owner != (idx.owner_id or 0):
            problems["owner_mismatch"].append(doc_id)
        elif checksum(data) != idx.checksum:
            problems["checksum_mismatch"].append(doc_id)
            if repair:
                idx.checksum = checksum(data); idx.save(update_fields=["checksum"]); fixed += 1  # accept the stored document as truth
    if mongo_up:
        for d in _mongo().find({"collection": {"$in": list(INDEXED)}}, {"_id": 1}):
            if d["_id"] not in indexed:
                problems["orphan_mongo"].append(d["_id"])
                if repair:
                    _mongo().delete_one({"_id": d["_id"]}); fixed += 1
    for r in PgDocument.objects.filter(collection__in=INDEXED):
        if r.doc_id not in indexed:
            problems["orphan_pg"].append(r.doc_id)
            if repair:
                r.delete(); fixed += 1
    total = sum(len(v) for v in problems.values())
    return {"checked": len(indexed), "mongo_checked": mongo_up, "problems": problems, "problem_count": total, "fixed": fixed, "consistent": total == 0 or (repair and fixed >= total)}


def purge_expired() -> int:
    """PostgreSQL has no TTL index, so expired fallback documents are removed here (MongoDB removes its own)."""
    return PgDocument.objects.filter(expires_at__lt=timezone.now()).delete()[0]


def sync_storage() -> int:
    """Move fallback documents into MongoDB once it is reachable. Returns how many were moved."""
    if get_mongo_client() is None or not mongo_ok(force=True):
        return 0
    moved = 0
    for r in PgDocument.objects.all():
        doc = {"_id": r.doc_id, "doc_id": r.doc_id, "owner": r.owner_id, "collection": r.collection, "key": r.key, "data": r.data, "created_at": r.created_at}
        if r.expires_at:
            doc["expires_at"] = r.expires_at
        _mongo().replace_one({"_id": r.doc_id}, doc, upsert=True)
        DocIndex.objects.filter(doc_id=r.doc_id).update(storage="mongo")
        r.delete(); moved += 1
    return moved
