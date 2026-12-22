"""Redis cache that degrades instead of failing.

Django's RedisCache raises when Redis is unreachable, and every throttled request and sign-in touches the cache, so a Redis
outage became an outage of the whole API. Here each call falls back to this process's memory (limits and lockouts still apply,
per process), and Redis is left alone for a few seconds before it is tried again.
"""
import logging
import time

from django.core.cache.backends.locmem import LocMemCache
from django.core.cache.backends.redis import RedisCache
from redis.exceptions import RedisError

log = logging.getLogger("studify")
RETRY_AFTER_SECONDS = 10


class ResilientRedisCache(RedisCache):
    def __init__(self, server, params):
        options = {"socket_connect_timeout": 1, "socket_timeout": 1, **params.get("OPTIONS", {})}
        super().__init__(server, {**params, "OPTIONS": options})
        self._local = LocMemCache("redis-fallback", {k: v for k, v in params.items() if k != "OPTIONS"})
        self._down_until = 0.0

    def _run(self, name, *args, **kwargs):
        if time.monotonic() >= self._down_until:
            try:
                return getattr(super(), name)(*args, **kwargs)
            except RedisError as exc:
                self._down_until = time.monotonic() + RETRY_AFTER_SECONDS
                log.error("Redis unavailable (%s): using in-process cache for %ss", type(exc).__name__, RETRY_AFTER_SECONDS)
        if name == "incr":  # the key may exist only in Redis
            self._local.add(args[0], 0, version=kwargs.get("version"))
        return getattr(self._local, name)(*args, **kwargs)

    def add(self, *args, **kwargs):
        return self._run("add", *args, **kwargs)

    def get(self, *args, **kwargs):
        return self._run("get", *args, **kwargs)

    def set(self, *args, **kwargs):
        return self._run("set", *args, **kwargs)

    def touch(self, *args, **kwargs):
        return self._run("touch", *args, **kwargs)

    def delete(self, *args, **kwargs):
        return self._run("delete", *args, **kwargs)

    def get_many(self, *args, **kwargs):
        return self._run("get_many", *args, **kwargs)

    def has_key(self, *args, **kwargs):
        return self._run("has_key", *args, **kwargs)

    def incr(self, *args, **kwargs):
        return self._run("incr", *args, **kwargs)

    def set_many(self, *args, **kwargs):
        return self._run("set_many", *args, **kwargs)

    def delete_many(self, *args, **kwargs):
        return self._run("delete_many", *args, **kwargs)

    def clear(self, *args, **kwargs):
        return self._run("clear", *args, **kwargs)
