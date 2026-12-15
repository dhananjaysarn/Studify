#!/usr/bin/env python3
"""Checks a LIVE Studify deployment end to end. Needs only Python 3.8+ (no installs).

    python scripts/verify_live.py --api https://YOUR-SERVICE.onrender.com --site https://YOUR-USER.github.io/studify

It creates one throwaway account (name "Live Check") and cleans up its test data. Add --read-only to skip writes.
"""
import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.request
import uuid
from urllib.parse import urlparse

ap = argparse.ArgumentParser()
ap.add_argument("--api", required=True, help="Render URL, e.g. https://studify-api.onrender.com")
ap.add_argument("--site", required=True, help="Frontend URL, e.g. https://user.github.io/studify")
ap.add_argument("--read-only", action="store_true")
args = ap.parse_args()
API = args.api.rstrip("/") + "/api/v1"
SITE = args.site.rstrip("/")
ORIGIN = "{0.scheme}://{0.netloc}".format(urlparse(SITE))
results = []


def call(method, url, body=None, headers=None, timeout=90):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode() or "null"
            return r.status, (json.loads(raw) if raw.strip().startswith(("{", "[", "null")) else raw), dict(r.headers)
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw), dict(e.headers)
        except ValueError:
            return e.code, raw, dict(e.headers)
    except Exception as e:  # network / DNS / timeout
        return 0, str(e), {}


def check(name, ok, fix=""):
    results.append(ok)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else f"\n      -> {fix}"))


print(f"API  {API}\nSITE {SITE}\n(first request can take up to a minute while the free Render server wakes up)\n")

# 1. server alive
t = time.time()
s, body, _ = call("GET", f"{API}/health/", timeout=120)
check(f"API is up ({time.time() - t:.0f}s)", s == 200, "Render > studify-api > Events/Logs. Deploy failed or the service is suspended. Check DJANGO_SECRET_KEY, DATABASE_URL, DJANGO_ALLOWED_HOSTS.")

# 2. CORS for the website origin
s, _, h = call("OPTIONS", f"{API}/auth/login/", headers={"Origin": ORIGIN, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type"})
allowed = {k.lower(): v for k, v in h.items()}.get("access-control-allow-origin", "")
check(f"CORS allows {ORIGIN}", allowed in (ORIGIN, "*"), f"Render > Environment: CORS_ALLOWED_ORIGINS={ORIGIN}  (origin only: no path, no trailing slash). Then redeploy.")

# 3. latest code deployed?
s, _, _ = call("GET", f"{API}/contact/")
check("Latest backend is deployed (contact endpoint exists)", s == 405, "Old code is running. Push to the branch Render builds (main) and wait for the deploy to finish.")
s, _, _ = call("GET", f"{API}/teamwork/projects/")
check("Team features are deployed (teamwork API exists)", s == 401, "Old code is running (no teamwork API). Push + deploy; migrations run in the build command.")

# 4. website points at this API
s, html, _ = call("GET", SITE + "/")
check("Website is reachable", s == 200 and "<div id=\"root\"" in str(html), "GitHub > Actions: the Pages workflow must succeed. Settings > Pages > Source = GitHub Actions.")
m = re.search(r'src="([^"]*assets/index-[^"]+\.js)"', str(html))
if m:
    js_url = m.group(1) if m.group(1).startswith("http") else SITE + "/" + m.group(1).lstrip("./").lstrip("/") if not m.group(1).startswith("/") else ORIGIN + m.group(1)
    s, js, _ = call("GET", js_url)
    host = urlparse(API).netloc
    check("Website was built with VITE_API_URL pointing at this API", s == 200 and host in str(js), "GitHub > Settings > Secrets > Actions: VITE_API_URL=" + API + "  then re-run the Pages workflow.")
    check("Supabase (Google/GitHub login) configured in the website build", s == 200 and ".supabase.co" in str(js), "Add secrets VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then re-run the Pages workflow. (Optional if you only use email login.)")

# 5. real account round trip
if not args.read_only:
    email, pw = f"live.check.{uuid.uuid4().hex[:8]}@example.com", "Aa1!livecheck"
    s, reg, _ = call("POST", f"{API}/auth/register/", {"name": "Live Check", "email": email, "password": pw})
    check("Register works (password rules: small, capital, number, symbol)", s == 201, f"Got {s}: {str(reg)[:160]}")
    tok = reg.get("access") if isinstance(reg, dict) else None
    if tok:
        H = {"Authorization": f"Bearer {tok}"}
        s, lg, _ = call("POST", f"{API}/auth/login/", {"email": email, "password": pw})
        check("Login works", s == 200 and "access" in (lg if isinstance(lg, dict) else {}), f"Got {s}")
        for label, path, payload in (("task", "tasks", {"title": "live check", "priority": "low", "completed": False}), ("goal", "goals", {"title": "live check"}), ("project", "projects", {"name": "live check", "description": "x"})):
            s, made, _ = call("POST", f"{API}/{path}/", payload, H)
            ok = s == 201 and isinstance(made, dict) and "id" in made
            s2 = s3 = 0
            if ok:
                s2, _, _ = call("PATCH", f"{API}/{path}/{made['id']}/", {"title": "edited"} if path != "projects" else {"name": "edited"}, H)
                s3, _, _ = call("DELETE", f"{API}/{path}/{made['id']}/", None, H)
            check(f"Add / edit / delete a {label}", ok and s2 == 200 and s3 == 204, f"create={s} edit={s2} delete={s3}: {str(made)[:140]}")
        s, _, _ = call("GET", f"{API}/teamwork/projects/", None, H)
        check("Team workspace API answers for a signed-in user", s == 200, f"Got {s}. Is migration teamwork.0001 applied? (Render build command must run migrate)")
        s, ai, _ = call("POST", f"{API}/ai/chat/", {"message": "Say hello in 3 words"}, H, timeout=60)
        check("AI chat answers (needs GEMINI_API_KEY on Render for best results)", s == 200, f"Got {s}: {str(ai)[:120]}")

failed = results.count(False)
print(f"\n{len(results) - failed}/{len(results)} checks passed" + ("" if not failed else f", {failed} need attention (see -> lines above)."))
sys.exit(1 if failed else 0)
