"""Temporary block for clients that probe for secrets or other software's admin pages. Normal students never hit these paths."""
import logging
import re

from django.core.cache import cache
from django.http import JsonResponse

log = logging.getLogger("studify.security")
PROBE = re.compile(r"(/\.env|/\.git|/\.aws|/wp-|/phpmyadmin|/vendor/phpunit|/cgi-bin|\.php$|\.asp$|\.\./)", re.I)
LIMIT, WINDOW = 5, 600  # five probes within ten minutes blocks that address for ten minutes


class AttackShield:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Render sits behind Cloudflare, which sets this header itself; X-Forwarded-For can be faked by the caller.
        ip = request.META.get("HTTP_CF_CONNECTING_IP") or request.META.get("REMOTE_ADDR", "")
        key = f"shield:{ip}"
        hits = cache.get(key, 0)
        if hits >= LIMIT:
            return JsonResponse({"message": "Too many suspicious requests. Try again later."}, status=429)
        if PROBE.search(request.path):
            cache.set(key, hits + 1, WINDOW)
            if hits + 1 == LIMIT:
                log.warning("Attack shield blocked an address after repeated probe requests")
            return JsonResponse({"message": "Not found."}, status=404)
        return self.get_response(request)
