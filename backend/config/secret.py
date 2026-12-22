"""Where DJANGO_SECRET_KEY comes from. Production needs a real one; local work gets a random key kept in an ignored file."""
import secrets
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured

PLACEHOLDERS = ("dev-only", "replace-with", "django-insecure", "changeme", "change-me")
MIN_LENGTH = 32


def load_secret_key(value: str, *, debug: bool, dev_key_file: Path) -> str:
    value = (value or "").strip()
    if not debug:
        if len(value) < MIN_LENGTH or value.lower().startswith(PLACEHOLDERS):
            raise ImproperlyConfigured(f"Set DJANGO_SECRET_KEY to a random value of at least {MIN_LENGTH} characters (or DJANGO_DEBUG=true for local work).")
        return value
    if value:
        return value
    try:
        saved = dev_key_file.read_text().strip()
        if saved:
            return saved
    except OSError:
        pass
    key = secrets.token_urlsafe(50)
    try:
        dev_key_file.write_text(key)
        dev_key_file.chmod(0o600)
    except OSError:
        pass  # read-only folder: a new key for each start
    return key
