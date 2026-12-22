from urllib.parse import quote, unquote


def encode_mongo_uri(uri: str) -> str:
    """Percent-encode the username and password, so a password containing @ : / # ? does not crash the driver."""
    scheme, sep, rest = uri.partition("://")
    userinfo, at, host = rest.rpartition("@")
    if not (sep and at):
        return uri
    user, colon, password = userinfo.partition(":")
    encode = lambda value: quote(unquote(value), safe="")  # noqa: E731 - already encoded values stay unchanged
    return f"{scheme}://{encode(user)}{colon}{encode(password)}@{host}"
