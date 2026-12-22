"""Starts Django + Vite on throwaway ports/DB, then drives a real browser. See e2e/README.md."""
import os
import signal
import subprocess
import sys
import tempfile
import time
import uuid
from pathlib import Path

import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest
import requests
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BACKEND_PORT, FRONTEND_PORT = 8765, 5199
API = f"http://127.0.0.1:{BACKEND_PORT}/api/v1"
SITE = f"http://127.0.0.1:{FRONTEND_PORT}"
DEMO = ("demo@studify.app", "StudifyDemo2026!")
PASSWORD = "Aa1!test"  # meets the four password rules


def _fake_ai_server(status: int, content: str):
    """A tiny pretend AI service (OpenAI chat format) so the whole path browser -> Vite -> Django -> provider chain runs for real."""
    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            self.rfile.read(int(self.headers.get("Content-Length", 0)))
            data = json.dumps({"choices": [{"message": {"content": content}}]} if status == 200 else {"error": "down"}).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}/v1"


FAKE_ANSWER = "Deadlock means processes wait on each other forever. (answered by the backup provider)"


def _wait(url: str, name: str, proc: subprocess.Popen, seconds: int = 90):
    for _ in range(seconds):
        if proc.poll() is not None:
            raise RuntimeError(f"{name} exited early (code {proc.returncode}). Check its log in {tempfile.gettempdir()}.")
        try:
            requests.get(url, timeout=1)
            return
        except requests.RequestException:
            time.sleep(1)
    raise RuntimeError(f"{name} did not start in {seconds}s")


@pytest.fixture(scope="session")
def servers():
    python = os.environ.get("E2E_BACKEND_PYTHON", sys.executable)
    db = Path(tempfile.mkdtemp()) / "e2e.sqlite3"
    broken, broken_url = _fake_ai_server(404, "")  # first provider is down ...
    backup, backup_url = _fake_ai_server(200, FAKE_ANSWER)  # ... the second answers
    env = {**os.environ, "SQLITE_PATH": str(db), "DJANGO_DEBUG": "true", "STUDIFY_THROTTLE_MULTIPLIER": "50",  # one test machine makes far more requests than a real student
           "NVIDIA_API_KEY": "test", "NVIDIA_API_URL": broken_url, "GROQ_API_KEY": "test", "GROQ_API_URL": backup_url,
           "GEMINI_API_KEY": "", "AI_COMPAT_URL": "", "AI_COMPAT_KEY": "", "AI_FREE_URL": "http://127.0.0.1:9/none", "AI_HEDGE_SECONDS": "1"}
    backend_dir = ROOT / "backend"
    for cmd in (["migrate", "-v0"], ["seed_demo_student"]):
        subprocess.run([python, "manage.py", *cmd], cwd=backend_dir, env=env, check=True, capture_output=True)
    procs = []
    log = lambda n: open(Path(tempfile.gettempdir()) / f"studify-e2e-{n}.log", "w")  # noqa: E731
    be = subprocess.Popen([python, "manage.py", "runserver", str(BACKEND_PORT), "--noreload"], cwd=backend_dir, env=env, stdout=log("backend"), stderr=subprocess.STDOUT, start_new_session=True)
    procs.append(be)
    fe_env = {**os.environ, "VITE_API_URL": "/api/v1", "BACKEND_URL": f"http://127.0.0.1:{BACKEND_PORT}", "VITE_SUPABASE_URL": "", "VITE_SUPABASE_ANON_KEY": ""}
    fe = subprocess.Popen(["npx", "vite", "--port", str(FRONTEND_PORT), "--host", "127.0.0.1", "--strictPort"], cwd=ROOT / "frontend", env=fe_env, stdout=log("frontend"), stderr=subprocess.STDOUT, start_new_session=True)
    procs.append(fe)
    try:
        _wait(f"http://127.0.0.1:{BACKEND_PORT}/api/v1/health/", "backend", be)
        _wait(SITE + "/", "frontend", fe)
        yield SITE
    finally:
        for p in procs:
            try:
                os.killpg(p.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass


@pytest.fixture(scope="session")
def browser(servers):
    with sync_playwright() as p:
        # Normally Playwright's own Chromium. For machines where `playwright install` is blocked, point E2E_CHROMIUM_PATH at any Chromium
        # (and E2E_CHROMIUM_ARGS at a JSON list of extra flags).
        args = json.loads(os.environ["E2E_CHROMIUM_ARGS"]) if os.environ.get("E2E_CHROMIUM_ARGS") else None
        b = p.chromium.launch(executable_path=os.environ.get("E2E_CHROMIUM_PATH") or None, args=args)
        yield b
        b.close()


@pytest.fixture()
def new_page(browser, servers):
    """Factory: each call returns a page in its own isolated browser context (own login)."""
    contexts = []

    def make(viewport=None, **options):
        ctx = browser.new_context(viewport=viewport or {"width": 1300, "height": 900}, reduced_motion="reduce", **options)
        ctx.set_default_timeout(15000)
        ctx.on("dialog", lambda d: d.accept())  # confirm() popups
        contexts.append(ctx)
        return ctx.new_page()

    yield make
    for c in contexts:
        c.close()


@pytest.fixture()
def page(new_page):
    return new_page()


def register_user(name: str):
    """Create a fresh account through the API. Returns (email, access_token)."""
    email = f"{name.lower().replace(' ', '.')}.{uuid.uuid4().hex[:6]}@example.com"
    r = requests.post(f"{API}/auth/register/", json={"name": name, "email": email, "password": PASSWORD}, timeout=20)
    assert r.status_code == 201, r.text
    return email, r.json()["access"]


def login(page, email=DEMO[0], password=DEMO[1]):
    page.goto(SITE + "/login")
    page.fill("input[type=email]", email)
    page.fill("input[type=password]", password)
    page.click("button:has-text('Sign in')")
    page.wait_for_url("**/dashboard**")
