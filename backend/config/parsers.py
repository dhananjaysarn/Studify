from rest_framework.exceptions import ParseError
from rest_framework.parsers import JSONParser


def _has_nul(value):
    if isinstance(value, str):
        return "\x00" in value
    if isinstance(value, dict):
        return any(_has_nul(k) or _has_nul(v) for k, v in value.items())
    return isinstance(value, list) and any(map(_has_nul, value))


class ObjectJSONParser(JSONParser):
    """Every endpoint expects a JSON object. A list, a bare string or a NUL character (which PostgreSQL cannot
    store) is the client's mistake, so answer 400 instead of crashing."""

    def parse(self, stream, media_type=None, parser_context=None):
        data = super().parse(stream, media_type, parser_context)
        if not isinstance(data, dict) or _has_nul(data):
            raise ParseError("Send a JSON object without NUL characters.")
        return data
