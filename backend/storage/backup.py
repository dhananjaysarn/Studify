"""Backup, verify and restore of everything a student owns: the database (PostgreSQL or SQLite), MongoDB (if used) and private uploaded files.

A backup is a folder with the data files and a manifest.json (sha256 of every file, row count of every table). `verify_backup` proves a backup is
usable WITHOUT touching live data: it restores into a scratch database, compares every row count with the manifest, then drops the scratch database.
`restore_backup` overwrites live data, so it only runs when explicitly told to."""
import base64
import hashlib
import json
import os
import shutil
import sqlite3
import subprocess
import tarfile
import tempfile
import logging
import uuid
from datetime import datetime, timezone
from pathlib import Path

from django.conf import settings
from django.db import connection

BACKUP_ROOT = Path(os.getenv("BACKUP_DIR", "") or Path(settings.BASE_DIR).parent / "backups")
FILE_DIRS = ("private_media", "media")  # uploaded files: private chat files / documents (backed up from their default place under the project)


class BackupError(Exception):
    """Readable message for the person running the command."""


def _need(binary):
    if not shutil.which(binary):
        raise BackupError(f"'{binary}' is not installed. Install the PostgreSQL client tools (pg_dump, pg_restore) and try again.")


def _sha(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def _pg():
    d = connection.settings_dict
    env = {**os.environ, **({"PGPASSWORD": str(d["PASSWORD"])} if d.get("PASSWORD") else {})}  # the password never appears in a command line
    base = ["-h", d.get("HOST") or "localhost", "-p", str(d.get("PORT") or 5432), "-U", d.get("USER") or "postgres"]
    return d["NAME"], base, env


def _run(cmd, env=None):
    r = subprocess.run(cmd, env=env, capture_output=True, text=True)
    if r.returncode != 0:
        raise BackupError(f"{Path(cmd[0]).name} failed: {r.stderr.strip()[:400]}")
    return r.stdout


def table_counts(conn=None) -> dict:
    """Row count of every table in the live database."""
    conn = conn or connection
    counts = {}
    with conn.cursor() as cur:
        for name in sorted(conn.introspection.table_names()):
            cur.execute(f"SELECT COUNT(*) FROM {conn.ops.quote_name(name)}")
            counts[name] = cur.fetchone()[0]
    return counts


log = logging.getLogger(__name__)
CHUNK = 1024 * 1024


# ---- optional encryption: set BACKUP_PASSPHRASE and every data file in a new backup is written encrypted (name + ".enc") ----
def _passphrase() -> str:
    return os.getenv("BACKUP_PASSPHRASE", "")


def _fernet(salt: bytes):
    from cryptography.fernet import Fernet

    key = hashlib.scrypt(_passphrase().encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return Fernet(base64.urlsafe_b64encode(key))


def _encrypt_file(src: Path, dst: Path) -> None:
    salt = os.urandom(16)
    f = _fernet(salt)
    with open(src, "rb") as r, open(dst, "wb") as w:
        w.write(salt)
        while chunk := r.read(CHUNK):
            token = f.encrypt(chunk)
            w.write(len(token).to_bytes(4, "big") + token)


def _decrypt_file(src: Path, dst: Path) -> None:
    from cryptography.fernet import InvalidToken

    if not _passphrase():
        raise BackupError("This backup is encrypted. Set BACKUP_PASSPHRASE to the passphrase used when it was made.")
    with open(src, "rb") as r, open(dst, "wb") as w:
        f = _fernet(r.read(16))
        try:
            while head := r.read(4):
                w.write(f.decrypt(r.read(int.from_bytes(head, "big"))))
        except InvalidToken as exc:
            raise BackupError("Could not decrypt the backup: wrong BACKUP_PASSPHRASE, or the file is damaged.") from exc


def _plain(folder: Path, manifest: dict, name: str, tmp: str) -> Path:
    """The readable version of one data file (decrypted into the scratch folder when the backup is encrypted)."""
    if name in manifest["files"]:
        return folder / name
    if name + ".enc" in manifest["files"]:
        out = Path(tmp) / name
        _decrypt_file(folder / (name + ".enc"), out)
        return out
    return folder / name


def _has(manifest: dict, name: str) -> bool:
    return name in manifest["files"] or name + ".enc" in manifest["files"]


def alert(message: str) -> None:
    """Tell the owner a backup failed: logs an error and, if BACKUP_ALERT_WEBHOOK is set (Slack, Discord, ntfy-style JSON hook), posts there."""
    log.error("BACKUP ALERT: %s", message)
    url = os.getenv("BACKUP_ALERT_WEBHOOK", "").strip()
    if not url.startswith("https://"):
        return
    try:
        import requests

        requests.post(url, json={"text": f"Studify backup: {message}", "content": f"Studify backup: {message}"}, timeout=10)
    except Exception:  # noqa: BLE001 - an unreachable webhook must not hide the original failure
        log.warning("Backup alert webhook could not be reached", exc_info=True)


def prune(root: Path, keep: int | None = None) -> list:
    """Retention: keep the newest BACKUP_KEEP backups (default 14) in the folder, delete older ones."""
    try:
        keep = int(os.getenv("BACKUP_KEEP", "14")) if keep is None else keep
    except ValueError:
        keep = 14
    if keep < 1:
        return []
    old = sorted(d for d in Path(root).glob("studify-*") if (d / "manifest.json").is_file())[:-keep]
    for d in old:
        shutil.rmtree(d, ignore_errors=True)
    return [d.name for d in old]


def _mongo_counts() -> dict:
    import pymongo

    client = pymongo.MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=8000)
    try:
        db = client[settings.MONGODB_DB]
        return {name: db[name].count_documents({}) for name in sorted(db.list_collection_names())}
    finally:
        client.close()


def _tar_inventory(tar_path: Path) -> dict:
    """sha256 and size of every uploaded file inside files.tar.gz, read back from the archive itself."""
    inv = {}
    with tarfile.open(tar_path) as tar:
        for m in tar.getmembers():
            if m.isfile():
                h = hashlib.sha256()
                with tar.extractfile(m) as fh:
                    while chunk := fh.read(CHUNK):
                        h.update(chunk)
                inv[m.name] = {"sha256": h.hexdigest(), "size": m.size}
    return inv


def _file_places() -> dict:
    """Where uploaded files really live (they can sit on a persistent disk, see MEDIA_ROOT / PRIVATE_MEDIA_ROOT)."""
    private = settings.STORAGES["private"].get("OPTIONS", {}).get("location") or Path(settings.BASE_DIR) / "private_media"
    return {"private_media": Path(private), "media": Path(settings.MEDIA_ROOT)}


def create_backup(out_root=None) -> Path:
    root = Path(out_root) if out_root else BACKUP_ROOT
    folder = root / f"studify-{datetime.now(timezone.utc):%Y%m%d-%H%M%S}"
    folder.mkdir(parents=True)
    connection.ensure_connection()
    files, notes, plain = {}, [], []
    if connection.vendor == "postgresql":
        _need("pg_dump")
        name, base, env = _pg()
        _run(["pg_dump", *base, "--format=custom", "--no-owner", "--no-privileges", "-f", str(folder / "database.dump"), name], env)
        plain.append("database.dump")
    elif connection.vendor == "sqlite":
        with open(folder / "database.sql", "w", encoding="utf-8") as f:  # one readable SQL script, taken in a single consistent read
            for line in connection.connection.iterdump():
                f.write(line + "\n")
        plain.append("database.sql")
    else:
        raise BackupError(f"Backups are not supported for the '{connection.vendor}' database.")
    places = _file_places()
    present = {arc: path for arc, path in places.items() if path.is_dir()}
    uploads = {}
    if present:
        with tarfile.open(folder / "files.tar.gz", "w:gz") as tar:
            for arc, path in present.items():
                tar.add(path, arcname=arc)
        uploads = _tar_inventory(folder / "files.tar.gz")
        plain.append("files.tar.gz")
    if os.environ.get("CHAT_FILES_BUCKET"):
        notes.append(f"Private files live in the bucket '{os.environ['CHAT_FILES_BUCKET']}', not on disk: they are NOT in this backup. Turn on bucket versioning / replication there.")
    mongo, mongo_counts = "not used", {}
    if settings.MONGODB_URI:
        if shutil.which("mongodump"):
            _run(["mongodump", f"--uri={settings.MONGODB_URI}", f"--db={settings.MONGODB_DB}", f"--archive={folder / 'mongo.archive'}", "--gzip"])
            mongo_counts = _mongo_counts()
            plain.append("mongo.archive")
            mongo = "dumped"
        else:
            mongo = "SKIPPED: mongodump is not installed (documents are also kept in PostgreSQL)"
            notes.append(mongo)
    encrypted = bool(_passphrase())
    for name in plain:
        if encrypted:
            _encrypt_file(folder / name, folder / (name + ".enc"))
            (folder / name).unlink()
            name += ".enc"
        files[name] = _sha(folder / name)
    manifest = {"created": datetime.now(timezone.utc).isoformat(), "engine": connection.vendor, "tables": table_counts(), "files": files,
                "uploads": uploads, "mongo": mongo, "mongo_counts": mongo_counts, "encrypted": encrypted, "notes": notes}
    (folder / "manifest.json").write_text(json.dumps(manifest, indent=2, sort_keys=True))
    prune(root)
    return folder


def _manifest(folder: Path) -> dict:
    folder = Path(folder)
    if not (folder / "manifest.json").is_file():
        raise BackupError(f"{folder} is not a Studify backup (manifest.json is missing).")
    manifest = json.loads((folder / "manifest.json").read_text())
    for name, digest in manifest["files"].items():
        if not (folder / name).is_file():
            raise BackupError(f"{name} is missing from the backup.")
        if _sha(folder / name) != digest:
            raise BackupError(f"{name} is damaged (checksum mismatch). Do not restore from this backup.")
    return manifest


def _verify_database(folder, manifest, tmp) -> dict:
    if manifest["engine"] == "postgresql":
        if connection.vendor != "postgresql":
            raise BackupError("This backup is from PostgreSQL; run the verification against a PostgreSQL setup.")
        _need("pg_restore")
        import psycopg
        name, base, env = _pg()
        scratch = f"studify_verify_{uuid.uuid4().hex[:8]}"
        d = connection.settings_dict
        admin = dict(host=d.get("HOST") or "localhost", port=d.get("PORT") or 5432, user=d.get("USER"), password=d.get("PASSWORD") or None, dbname="postgres", autocommit=True)
        with psycopg.connect(**admin) as c:
            c.execute(f'CREATE DATABASE "{scratch}"')
        try:
            _run(["pg_restore", *base, "--no-owner", "--no-privileges", "-d", scratch, str(_plain(folder, manifest, "database.dump", tmp))], env)
            with psycopg.connect(**{**admin, "dbname": scratch}) as c:
                found = {t: c.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0] for t in manifest["tables"] if c.execute("SELECT to_regclass(%s)", (f'public."{t}"',)).fetchone()[0]}
        finally:
            with psycopg.connect(**admin) as c:
                c.execute(f'DROP DATABASE IF EXISTS "{scratch}" WITH (FORCE)')
    else:
        db = sqlite3.connect(":memory:")
        db.executescript(_plain(folder, manifest, "database.sql", tmp).read_text(encoding="utf-8"))
        found = {t: db.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0] for t in manifest["tables"]}
        db.close()
    wrong = {t: (n, found.get(t)) for t, n in manifest["tables"].items() if found.get(t) != n}
    if wrong:
        raise BackupError("Restore check FAILED. Tables whose rows differ (expected, found): " + json.dumps(wrong))
    return {"status": "verified", "tables": len(manifest["tables"]), "rows": sum(manifest["tables"].values())}


def _verify_files(folder, manifest, tmp) -> dict:
    if not _has(manifest, "files.tar.gz"):
        return {"status": "none", "detail": "no uploaded files were on disk when the backup was made"}
    expected = manifest.get("uploads", {})
    out = Path(tmp) / "unpacked"
    with tarfile.open(_plain(folder, manifest, "files.tar.gz", tmp)) as tar:
        tar.extractall(out, filter="data")
    bad = []
    for rel, meta in expected.items():
        f = out / rel
        if not f.is_file() or _sha(f) != meta["sha256"]:
            bad.append(rel)
    if bad:
        raise BackupError(f"Restore check FAILED. {len(bad)} uploaded file(s) did not come back intact, e.g. {bad[0]}")
    return {"status": "verified", "files": len(expected), "bytes": sum(m["size"] for m in expected.values())}


def _verify_mongo(folder, manifest, tmp) -> dict:
    if manifest.get("mongo") == "not used":
        return {"status": "none", "detail": "MongoDB was not in use"}
    if not _has(manifest, "mongo.archive"):
        return {"status": "NOT VERIFIED", "detail": manifest.get("mongo", "no MongoDB archive in this backup")}
    if not (shutil.which("mongorestore") and settings.MONGODB_URI):
        return {"status": "NOT VERIFIED", "detail": "mongorestore is not installed or MONGODB_URI is empty, so the MongoDB archive was only checksum-checked, not restored"}
    import pymongo

    scratch = f"studify_verify_{uuid.uuid4().hex[:8]}"
    archive = _plain(folder, manifest, "mongo.archive", tmp)
    _run(["mongorestore", f"--uri={settings.MONGODB_URI}", f"--archive={archive}", "--gzip", f"--nsFrom={settings.MONGODB_DB}.*", f"--nsTo={scratch}.*"])
    client = pymongo.MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=8000)
    try:
        db = client[scratch]
        found = {n: db[n].count_documents({}) for n in db.list_collection_names()}
    finally:
        client.drop_database(scratch)
        client.close()
    wrong = {n: (c, found.get(n)) for n, c in manifest.get("mongo_counts", {}).items() if found.get(n) != c}
    if wrong:
        raise BackupError("Restore check FAILED. MongoDB collections whose documents differ (expected, found): " + json.dumps(wrong))
    return {"status": "verified", "collections": len(found), "documents": sum(found.values())}


def verify_backup(folder) -> dict:
    """Checks every checksum, then proves each part restores on its own: database (scratch database, every row count), uploaded files (unpacked and
    every file re-hashed) and MongoDB (scratch database, every collection count). A part that could not be restored here is reported as
    NOT VERIFIED, never as good. Live data is never touched."""
    folder = Path(folder)
    manifest = _manifest(folder)
    with tempfile.TemporaryDirectory() as tmp:
        components = {"database": _verify_database(folder, manifest, tmp), "files": _verify_files(folder, manifest, tmp), "mongodb": _verify_mongo(folder, manifest, tmp)}
    unverified = [k for k, v in components.items() if v["status"] == "NOT VERIFIED"]
    db = components["database"]
    return {"tables": db["tables"], "rows": db["rows"], "files": sorted(manifest["files"]), "created": manifest["created"], "encrypted": bool(manifest.get("encrypted")),
            "components": components, "fully_verified": not unverified, "not_verified": unverified, "notes": manifest.get("notes", [])}


def restore_backup(folder) -> list:
    """Replaces the live data with the backup. Callers must have asked for this explicitly."""
    folder = Path(folder)
    manifest = _manifest(folder)
    done = []
    with tempfile.TemporaryDirectory() as tmp:
        if manifest["engine"] == "postgresql":
            if connection.vendor != "postgresql":
                raise BackupError("This backup is from PostgreSQL; point DATABASE_URL at a PostgreSQL database first.")
            _need("pg_restore")
            name, base, env = _pg()
            dump = _plain(folder, manifest, "database.dump", tmp)
            connection.close()
            _run(["pg_restore", *base, "--clean", "--if-exists", "--no-owner", "--no-privileges", "-d", name, str(dump)], env)
        else:
            if connection.vendor != "sqlite" or str(connection.settings_dict["NAME"]).startswith("file:") or str(connection.settings_dict["NAME"]) == ":memory:":
                raise BackupError("This backup is from SQLite; the target must be a SQLite database file.")
            target = str(connection.settings_dict["NAME"])
            fresh = sqlite3.connect(target + ".restoring")
            fresh.executescript(_plain(folder, manifest, "database.sql", tmp).read_text(encoding="utf-8"))
            fresh.close()
            connection.close()
            os.replace(target + ".restoring", target)
        done.append("database")
        if _has(manifest, "files.tar.gz"):
            with tarfile.open(_plain(folder, manifest, "files.tar.gz", tmp)) as tar:
                unpacked = Path(tmp) / "unpacked"
                tar.extractall(unpacked, filter="data")  # refuses paths that would escape the folder
            for arc, target in _file_places().items():
                if (unpacked / arc).is_dir():
                    shutil.copytree(unpacked / arc, target, dirs_exist_ok=True)
            done.append("files")
        if _has(manifest, "mongo.archive"):
            if shutil.which("mongorestore") and settings.MONGODB_URI:
                _run(["mongorestore", f"--uri={settings.MONGODB_URI}", f"--archive={_plain(folder, manifest, 'mongo.archive', tmp)}", "--gzip", "--drop"])
                done.append("mongodb")
            else:
                done.append("mongodb SKIPPED (mongorestore missing or MONGODB_URI empty)")
    return done
