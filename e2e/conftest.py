"""Starts Django + Vite on throwaway ports/DB, then drives a real browser. See e2e/README.md."""
import os
import signal
import subprocess
import sys
import tempfile
import time
import uuid
from pathlib import Path

import pytest
import requests
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BACKEND_PORT, FRONTEND_PORT = 8765, 5199
API = f"http://127.0.0.1:{BACKEND_PORT}/api/v1"
SITE = f"http://127.0.0.1:{FRONTEND_PORT}"
DEMO = ("demo@studify.app", "StudifyDemo2026!")
PASSWORD = "Aa1!test"  # meets the four password rules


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
    env = {**os.environ, "SQLITE_PATH": str(db), "DJANGO_DEBUG": "true", "STUDIFY_THROTTLE_MULTIPLIER": "50"}  # one test machine makes far more requests than a real student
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
        b = p.chromium.launch()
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
