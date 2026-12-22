import re

from django.core.exceptions import ValidationError

RULES = (
    (r"[a-z]", "one small letter"),
    (r"[A-Z]", "one capital letter"),
    (r"\d", "one number"),
    (r"[^A-Za-z0-9]", "one special symbol"),
)


class CharacterRulesValidator:
    """One small letter, one capital letter, one number and one special symbol (length and common-password checks are Django's own)."""

    def validate(self, password, user=None):
        missing = [label for pattern, label in RULES if not re.search(pattern, password or "")]
        if missing:
            raise ValidationError("Password needs " + ", ".join(missing) + ".", code="password_rules")

    def get_help_text(self):
        return "Your password needs one small letter, one capital letter, one number and one special symbol."
