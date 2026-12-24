"""DATABASE_URL -> Django settings."""
from urllib.parse import parse_qs, unquote, urlparse

from django.core.exceptions import ImproperlyConfigured


def database_from_url(url: str, *, conn_max_age: int = 60, sslmode: str = ""):
    """PostgreSQL settings, or None for an empty or sqlite URL (SQLite stays in charge). Anything else is a mistake and stops the start."""
    if not url or url.startswith("sqlite:"):
        return None
    parsed = urlparse(url)
    if parsed.scheme not in ("postgres", "postgresql"):
        raise ImproperlyConfigured("DATABASE_URL must start with postgresql:// (or be empty to use SQLite).")
    query = parse_qs(parsed.query)
    return {
        "ENGINE": "django.db.backends.postgresql",
        # Characters such as @ : / # in a password are written %40 %3A... in a URL and must be decoded.
        "NAME": unquote(parsed.path.lstrip("/")),
        "USER": unquote(parsed.username or ""),
        "PASSWORD": unquote(parsed.password or ""),
        "HOST": parsed.hostname or "",
        "PORT": str(parsed.port or 5432),
        "CONN_MAX_AGE": conn_max_age,
        "CONN_HEALTH_CHECKS": True,
        "OPTIONS": {"sslmode": sslmode or query.get("sslmode", ["require"])[0]},
    }


def use_transaction_pooler(db: dict, argv0: str) -> dict:
    """Supabase's session pooler (port 5432) allows only a few clients, so web threads exhaust it and requests fail with 500.
    The web server uses the transaction pooler (6543) instead. manage.py commands (migrate, backup) keep the session pooler."""
    if not db["HOST"].endswith("pooler.supabase.com") or db["PORT"] != "5432" or argv0.endswith("manage.py"):
        return db
    return {**db, "PORT": "6543", "CONN_MAX_AGE": 0, "DISABLE_SERVER_SIDE_CURSORS": True,
            "OPTIONS": {**db["OPTIONS"], "prepare_threshold": None}}  # prepared statements cannot cross transactions
