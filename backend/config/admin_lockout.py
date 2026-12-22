"""Django's /admin/ sign-in has no limit of its own. Same numbers as the API: 5 wrong tries per name and address, 40 per address."""
from django.core.cache import cache
from django.http import HttpResponse

from accounts.netutil import client_ip

MAX_PER_NAME, MAX_PER_IP, SECONDS = 5, 40, 15 * 60


class AdminLoginLockout:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if not (request.method == "POST" and request.path == "/admin/login/"):
            return self.get_response(request)
        ip = client_ip(request)
        name = str(request.POST.get("username", "")).lower().strip()[:254]
        pair, per_ip = f"admin-fail:{ip}:{name}", f"admin-fail-ip:{ip}"
        if cache.get(pair, 0) >= MAX_PER_NAME or cache.get(per_ip, 0) >= MAX_PER_IP:
            response = HttpResponse("Too many failed sign-in attempts. Please wait 15 minutes.", status=429, content_type="text/plain")
            response["Retry-After"] = str(SECONDS)
            return response
        response = self.get_response(request)
        if response.status_code == 302:  # signed in
            cache.delete(pair)
        elif response.status_code == 200:  # the form again: wrong name or password
            for key in (pair, per_ip):
                cache.add(key, 0, SECONDS)
                cache.incr(key)
        return response
