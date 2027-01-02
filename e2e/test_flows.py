"""End-to-end browser tests for Studify's main flows. Run: pytest e2e -v"""
import re
import time
from pathlib import Path
import uuid

import requests
from playwright.sync_api import expect

from conftest import API, PASSWORD, SITE, login, register_user


def uid() -> str:
    return uuid.uuid4().hex[:6]


# ---------------------------------------------------------------- public pages / auth
def test_public_pages_load(page):
    for path in ["/", "/about", "/contact", "/reviews", "/login", "/register"]:
        page.goto(SITE + path)
        page.wait_for_function("() => document.body.innerText.trim().length > 150")  # pages load on demand


def test_register_enforces_the_password_rules(page):
    page.goto(SITE + "/register")
    page.fill("#name", "QA Tester")
    page.fill("#email", f"qa.{uid()}@example.com")
    checklist = page.locator("ul[aria-label='Password requirements'] li")
    page.fill("#pw", "a")
    expect(checklist.nth(0)).to_contain_text("✓")
    expect(checklist.nth(1)).to_contain_text("○")
    page.fill("#pw", "abcdefgh12")  # long but missing capital + special
    page.fill("#cf", "abcdefgh12")
    page.check("input[type=checkbox]")
    page.click("button:has-text('Create account')")
    expect(page.locator("[role=alert]").first).to_contain_text("one capital letter")
    page.fill("#pw", PASSWORD)  # meets every rule
    page.fill("#cf", PASSWORD)
    page.click("button:has-text('Create account')")
    page.wait_for_url("**/dashboard**")


def test_wrong_password_does_not_log_in(page):
    page.goto(SITE + "/login")
    page.fill("input[type=email]", "demo@studify.app")
    page.fill("input[type=password]", "Wrong-Pass1!")
    page.click("button:has-text('Sign in')")
    page.wait_for_timeout(1500)
    assert "/login" in page.url


def test_contact_form_is_saved(page):
    page.goto(SITE + "/contact")
    page.locator("input[type=text]:visible").first.fill("QA Tester")
    page.fill("input[type=email]", "qa@example.com")
    page.locator("textarea:visible").first.fill("Hello team, this is an automated end to end test message.")
    with page.expect_response(lambda r: r.url.endswith("/contact/") and r.request.method == "POST") as resp:
        page.get_by_role("button", name=re.compile("send", re.I)).first.click()
    assert resp.value.status == 201


# ---------------------------------------------------------------- Grow
def test_grow_tasks_and_goals(page):
    login(page)
    page.goto(SITE + "/grow")
    page.click("button:has-text('Add Task')")
    page.fill("input[placeholder^='e.g. Read Docker']", "E2E Task")
    page.click("button:has-text('Create Task')")
    expect(page.get_by_text("E2E Task").first).to_be_visible()
    toggle = page.locator("[role=checkbox]", has_text="E2E Task").first
    toggle.click()
    expect(toggle).to_have_attribute("aria-checked", "true")
    page.locator("[aria-label='Delete E2E Task']").first.click()
    expect(page.get_by_text("E2E Task")).to_have_count(0)
    # a seeded task must still be deletable after a full reload (regression: ids used to load as "")
    page.reload()
    page.locator("[aria-label^='Delete Finish DBMS']").first.click()
    expect(page.get_by_text("Finish DBMS normalization diagrams")).to_have_count(0)
    page.click("button:has-text('New Goal')")
    page.fill("input[placeholder^='e.g. Finish Docker']", "E2E Goal")
    page.get_by_role("button", name="Create Goal").click()
    expect(page.get_by_text("E2E Goal").first).to_be_visible()
    page.locator("[aria-label='Delete E2E Goal']").first.click()
    expect(page.get_by_text("E2E Goal")).to_have_count(0)


# ---------------------------------------------------------------- Profile
def test_profile_skill_certificate_and_about(page):
    login(page)
    page.goto(SITE + "/profile")
    page.click("summary:has-text('Skills, projects and certificates')")
    page.fill("input[placeholder='Skill, e.g. React']", "E2ESkill")
    page.fill("input[placeholder='Category']", "Testing")
    page.click("button:has-text('Add skill')")
    expect(page.get_by_text("E2ESkill").first).to_be_visible()
    page.locator("span", has_text="E2ESkill").first.locator("button").last.click()
    expect(page.get_by_text("E2ESkill")).to_have_count(0)
    page.fill("input[placeholder='Certificate name']", "E2ECert")
    page.fill("input[placeholder='Issuer']", "E2E Org")
    page.click("button:has-text('Add certificate')")
    expect(page.get_by_text("E2ECert").first).to_be_visible()
    page.reload()
    page.click("summary:has-text('Skills, projects and certificates')")
    page.locator("div.rounded-xl", has_text="Python for Everybody").last.locator("button").last.click()
    expect(page.get_by_text("Python for Everybody")).to_have_count(0)
    page.click("button:has-text('Edit Profile')")
    page.locator("label:has-text('About') + textarea").fill("E2E about text")
    page.click("button:has-text('Save profile')")
    expect(page.get_by_text("E2E about text").first).to_be_visible()
    page.reload()
    expect(page.get_by_text("E2E about text").first).to_be_visible()


# ---------------------------------------------------------------- Career
def test_career_guidance_and_jobs(page):
    login(page)
    page.goto(SITE + "/career?tab=guidance")
    expect(page.get_by_text("Skill readiness")).to_be_visible()
    expect(page.get_by_text("See jobs and internships in Discover")).to_be_visible()
    page.select_option("select[aria-label='Target role']", "Data Analyst")
    expect(page.get_by_text("Your path to Data Analyst")).to_be_visible()
    page.reload()
    expect(page.get_by_text("Your path to Data Analyst")).to_be_visible()  # persisted on the server
    page.click("[role=tab]:has-text('Resume')")
    expect(page.get_by_role("tab", name="Resume")).to_have_attribute("aria-selected", "true")
    expect(page.get_by_role("tab", name="Guidance")).to_have_attribute("aria-selected", "false")


# ---------------------------------------------------------------- Build (projects + teamwork)
def add_project(page, name):
    page.fill("input[placeholder='Project name']", name)
    page.fill("input[placeholder^='Technologies']", "React, Django")
    page.fill("input[placeholder='Your role']", "Lead")
    page.fill("textarea[placeholder='What does it do?']", "automated test project")
    page.click("button:has-text('Add project')")
    expect(page.get_by_text(name).first).to_be_visible()


def open_workspace(page, name):
    page.locator("div.rounded-xl", has_text=name).last.get_by_role("button", name="Open workspace").click()
    expect(page.get_by_role("heading", name=name)).to_be_visible()


def test_build_project_add_and_delete(page):
    login(page)
    page.goto(SITE + "/build")
    name = f"Solo {uid()}"
    add_project(page, name)
    page.locator("div.rounded-xl", has_text=name).last.get_by_role("button", name="Delete").first.click()
    expect(page.get_by_text(name)).to_have_count(0)


def test_build_team_workflow_between_two_students(new_page):
    owner_email, _ = register_user("Olivia Owner")
    mate_email, mate_token = register_user("Casey Mate")
    mate_id = requests.get(f"{API}/profile/", headers={"Authorization": f"Bearer {mate_token}"}, timeout=20).json()["data"]["personal_id"]
    name = f"Team {uid()}"

    owner = new_page()
    login(owner, owner_email, PASSWORD)
    owner.goto(SITE + "/build")
    add_project(owner, name)
    open_workspace(owner, name)

    # milestone
    owner.click("[role=tab]:has-text('Milestones')")
    owner.fill("input[aria-label='Milestone title']", "Working prototype")
    owner.click("button:has-text('Add milestone')")
    expect(owner.get_by_text("Working prototype")).to_be_visible()

    # invite by Studify ID (and a bad ID is refused)
    owner.click("[role=tab]:has-text('Team')")
    owner.fill("input[aria-label='Email or Studify ID']", "STU-DOESNOTEXIST")
    owner.click("button:has-text('Send invite')")
    expect(owner.locator("[role=alert]").first).to_contain_text("No Studify account")
    owner.fill("input[aria-label='Email or Studify ID']", mate_id)
    owner.click("button:has-text('Send invite')")
    expect(owner.get_by_text("Waiting for an answer")).to_be_visible()

    # teammate accepts
    mate = new_page()
    login(mate, mate_email, PASSWORD)
    mate.goto(SITE + "/build")
    expect(mate.get_by_text("invited you to")).to_be_visible()
    mate.get_by_role("button", name="Accept").click()
    expect(mate.get_by_role("heading", name=name)).to_be_visible()  # workspace opens straight away
    mate.click("[role=tab]:has-text('Milestones')")
    expect(mate.get_by_text("Only the project owner can change milestones.")).to_be_visible()  # members are read-only here

    # owner assigns a task to the teammate
    owner.reload()
    open_workspace(owner, name)
    owner.fill("input[aria-label='Task title']", "Build login page")
    owner.select_option("select[aria-label='Assign to']", label=next(o for o in owner.locator("select[aria-label='Assign to'] option").all_text_contents() if "Casey" in o))
    owner.click("button:has-text('Add task')")
    task = owner.locator("article", has_text="Build login page")
    expect(task).to_be_visible()

    # teammate moves it to done and writes in the discussion
    mate.reload()
    mate.get_by_role("button", name="Open workspace").first.click()
    mate.select_option("select[aria-label='Status for Build login page']", "doing")
    expect(mate.locator("[aria-label='In progress column']").get_by_text("Build login page")).to_be_visible()
    mate.select_option("select[aria-label='Status for Build login page']", "done")
    expect(mate.locator("[aria-label='Done column']").get_by_text("Build login page")).to_be_visible()
    mate.click("[role=tab]:has-text('Discussion')")
    mate.fill("textarea[aria-label='Write a message']", "Login page is finished!")
    mate.click("button:has-text('Send')")
    expect(mate.get_by_text("Login page is finished!")).to_be_visible()

    # owner sees the progress and the message
    owner.reload()
    open_workspace(owner, name)
    expect(owner.get_by_text("1/1 tasks done")).to_be_visible()
    owner.click("[role=tab]:has-text('Discussion')")
    expect(owner.get_by_text("Login page is finished!")).to_be_visible()
    # the assignment notification reached the teammate
    mate_notes = requests.get(f"{API}/notifications/", headers={"Authorization": f"Bearer {mate_token}"}, timeout=20).json()
    notes = mate_notes["results"] if isinstance(mate_notes, dict) else mate_notes
    assert any(n["title"] == "New task assigned" for n in notes)


def test_stranger_cannot_open_someone_elses_project(new_page):
    owner_email, owner_token = register_user("Pat Private")
    _, stranger_token = register_user("Sam Stranger")
    h = {"Authorization": f"Bearer {owner_token}"}
    created = requests.post(f"{API}/projects/", json={"name": "Secret", "description": "x"}, headers=h, timeout=20).json()
    r = requests.get(f"{API}/teamwork/projects/{created['id']}/", headers={"Authorization": f"Bearer {stranger_token}"}, timeout=20)
    assert r.status_code == 404


def test_build_startup_plan_is_saved(page):
    login(page)
    page.goto(SITE + "/build")
    name = f"Plan {uid()}"
    add_project(page, name)
    open_workspace(page, name)
    page.click("[role=tab]:has-text('Plan')")
    expect(page.get_by_text("Plan completeness: 0/7 sections")).to_be_visible()
    page.fill("textarea[aria-label='Problem']", "Students lose track of deadlines.")
    page.fill("textarea[aria-label='One-line pitch']", "We help students never miss a deadline.")
    page.click("button:has-text('Save plan')")
    expect(page.get_by_text("Plan saved.")).to_be_visible()
    expect(page.get_by_text("Plan completeness: 2/7 sections")).to_be_visible()
    page.reload()
    open_workspace(page, name)
    page.click("[role=tab]:has-text('Plan')")
    expect(page.locator("textarea[aria-label='Problem']")).to_have_value("Students lose track of deadlines.")


# ---------------------------------------------------------------- AI chat (the AI service itself is simulated)
def _open_chat(page):
    login(page)
    page.goto(SITE + "/ai-brain")
    box = page.get_by_label("Message AI Tutor")
    expect(box).to_be_visible()
    return box


def test_ai_chat_shows_the_answer(page):
    answer = {"conversation_id": 7, "message": {"id": 99, "role": "mentor", "content": "A deadlock is when processes wait for each other forever.", "created_at": "2026-12-12T10:00:00Z", "actions": []}}
    page.route("**/api/v1/ai/chat/", lambda r: r.fulfill(status=201, content_type="application/json", body=__import__("json").dumps(answer)))
    box = _open_chat(page)
    box.fill("What is a deadlock?")
    box.press("Enter")
    expect(page.get_by_text("A deadlock is when processes wait for each other forever.")).to_be_visible()
    expect(page.get_by_text("What is a deadlock?").first).to_be_visible()


def test_ai_chat_failure_keeps_the_question_and_explains(page):
    page.route("**/api/v1/ai/chat/", lambda r: r.fulfill(status=503, content_type="application/json", body='{"message": "AI service is temporarily unavailable."}'))
    box = _open_chat(page)
    box.fill("Explain normalization please")
    box.press("Enter")
    expect(page.get_by_text("The AI is busy right now")).to_be_visible()
    expect(box).to_have_value("Explain normalization please")  # nothing is lost, the student can just press send again


def test_ai_chat_real_backend_switches_to_the_backup_provider(page):
    """No mocking: the first provider is down (404), the real backend moves on to the second and the student sees its answer."""
    from conftest import FAKE_ANSWER

    box = _open_chat(page)
    box.fill("What is deadlock in Operating Systems?")
    box.press("Enter")
    expect(page.get_by_text(FAKE_ANSWER)).to_be_visible(timeout=20000)
    page.reload()  # the conversation is saved on the server
    assert "AI is busy" not in page.content()


def test_ai_status_lists_every_provider(page):
    import requests as http
    from conftest import API, register_user

    _, token = register_user("Status Checker")
    body = http.get(f"{API}/ai/status/", headers={"Authorization": f"Bearer {token}"}, timeout=20).json()
    names = [p["name"] for p in body["providers"]]
    assert names == ["nvidia", "groq", "cerebras", "openrouter", "compat", "gemini", "free"]
    active = {p["name"] for p in body["providers"] if p["active"]}
    assert {"nvidia", "groq", "free"} <= active


def test_ai_chat_rate_limit_message(page):
    page.route("**/api/v1/ai/chat/", lambda r: r.fulfill(status=429, content_type="application/json", body='{"detail": "Request was throttled."}'))
    box = _open_chat(page)
    box.fill("one more question")
    box.press("Enter")
    expect(page.get_by_text("You are sending messages too fast")).to_be_visible()


# ---------------------------------------------------------------- Build: files + hackathons
def test_build_files_and_hackathons(page, tmp_path):
    login(page)
    page.goto(SITE + "/build")
    name = f"Files {uid()}"
    add_project(page, name)
    open_workspace(page, name)
    # files
    page.click("[role=tab]:has-text('Files')")
    note = tmp_path / "pitch-notes.txt"
    note.write_text("our pitch notes")
    page.set_input_files("input[aria-label='Upload a file']", str(note))
    expect(page.get_by_text("pitch-notes.txt")).to_be_visible()
    with page.expect_download() as dl:
        page.click("button[aria-label='Download pitch-notes.txt']")
    assert open(dl.value.path()).read() == "our pitch notes"
    bad = tmp_path / "virus.exe"
    bad.write_bytes(b"MZ")
    page.set_input_files("input[aria-label='Upload a file']", str(bad))
    expect(page.locator("[role=alert]").first).to_contain_text("not allowed")
    page.click("button[aria-label='Delete pitch-notes.txt']")
    expect(page.get_by_text("pitch-notes.txt")).to_have_count(0)
    # hackathons
    page.click("[role=tab]:has-text('Hackathons')")
    page.fill("input[aria-label='Hackathon name']", "Smart India Hackathon")
    page.fill("input[aria-label='Hackathon link']", "https://example.org/sih")
    page.fill("input[aria-label='Submission deadline']", "2030-01-20")
    page.click("button:has-text('Add hackathon')")
    expect(page.get_by_text("Smart India Hackathon")).to_be_visible()
    expect(page.get_by_text("days left").first).to_be_visible()
    page.select_option("select[aria-label='Status of Smart India Hackathon']", "Registered")
    page.reload()
    open_workspace(page, name)
    page.click("[role=tab]:has-text('Hackathons')")
    expect(page.locator("select[aria-label='Status of Smart India Hackathon']")).to_have_value("Registered")
    page.click("button[aria-label='Delete Smart India Hackathon']")
    expect(page.get_by_text("Smart India Hackathon")).to_have_count(0)


# ---------------------------------------------------------------- Career: interview practice
def test_career_interview_practice(page):
    login(page)
    page.goto(SITE + "/career?tab=interview")
    page.select_option("select[aria-label='Course']", "Pharmacy (D.Pharm / B.Pharm)")
    page.click("button:has-text('Start interview')")
    expect(page.get_by_text("What is pharmacology?")).to_be_visible()
    page.select_option("select[aria-label='Course']", "Computer / IT / BCA / MCA")
    page.select_option("select[aria-label='Field']", "DBMS")
    page.select_option("select[aria-label='Difficulty']", "Medium")
    page.click("button:has-text('Start interview')")
    expect(page.get_by_text("Explain 1NF, 2NF and 3NF.")).to_be_visible()
    page.click("button:has-text('Next question')")
    expect(page.get_by_text("What are the types of SQL joins?")).to_be_visible()


# ---------------------------------------------------------------- security + accessibility
def test_login_pauses_after_repeated_wrong_passwords(page):
    email, _ = register_user("Lock Test")
    page.goto(SITE + "/login")
    for _ in range(5):
        page.fill("input[type=email]", email)
        page.fill("input[type=password]", "Wrong-Pass1!")
        page.click("button:has-text('Sign in')")
        expect(page.locator("[role=alert]").first).to_be_visible()
    page.fill("input[type=password]", PASSWORD)  # even the right password is refused during the pause
    page.click("button:has-text('Sign in')")
    expect(page.get_by_text("Too many failed sign-in attempts")).to_be_visible()
    assert "/login" in page.url


def test_skip_link_jumps_to_the_content(page):
    login(page)
    page.goto(SITE + "/dashboard/overview")
    page.wait_for_function("() => document.body.innerText.trim().length > 150")
    page.wait_for_timeout(800)  # let the page settle so focus starts at the top
    page.keyboard.press("Tab")
    link = page.get_by_role("link", name="Skip to main content")
    expect(link).to_be_focused()
    expect(link).to_be_visible()
    page.keyboard.press("Enter")
    expect(page.locator("#main-content")).to_be_focused()


AXE_JS = (Path(__file__).resolve().parent.parent / "frontend" / "node_modules" / "axe-core" / "axe.min.js").read_text()
AXE_RUN = """async () => (await axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']}}))
  .violations.map(v => v.id + ' (' + v.impact + ') x' + v.nodes.length + ': ' + v.nodes[0].html.slice(0, 120))"""


def assert_accessible(page, where):
    page.evaluate(AXE_JS)
    problems = page.evaluate(AXE_RUN)
    assert problems == [], f"Accessibility problems on {where}:\n  " + "\n  ".join(problems)


PUBLIC_PAGES = ["/", "/about", "/contact", "/reviews", "/login", "/register"]
APP_PAGES = ["/dashboard", "/dashboard/overview", "/learn", "/ai-brain", "/build", "/connect", "/grow", "/discover", "/career", "/career?tab=interview", "/profile"]


def test_public_pages_are_accessible(page):
    for path in PUBLIC_PAGES:
        page.goto(SITE + path)
        page.wait_for_function("() => document.body.innerText.trim().length > 150")
        assert_accessible(page, path)


def test_app_pages_are_accessible(page):
    login(page)
    for path in APP_PAGES:
        page.goto(SITE + path)
        page.wait_for_function("() => document.body.innerText.trim().length > 150")
        page.wait_for_timeout(800)
        assert_accessible(page, path)


def test_project_workspace_tabs_are_accessible(page):
    login(page)
    page.goto(SITE + "/build")
    name = f"A11y {uid()}"
    add_project(page, name)
    open_workspace(page, name)
    for tab in ["Tasks", "Milestones", "Plan", "Files", "Hackathons", "Team", "Discussion"]:
        page.click(f"[role=tab]:has-text('{tab}')")
        page.wait_for_timeout(500)
        assert_accessible(page, f"Build > {tab}")


def test_pages_fit_a_phone_screen(new_page):
    page = new_page(viewport={"width": 375, "height": 800}, is_mobile=True, has_touch=True)
    check = "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
    for path in PUBLIC_PAGES:
        page.goto(SITE + path)
        page.wait_for_function("() => document.body.innerText.trim().length > 150")
        assert page.evaluate(check) <= 0, f"{path} scrolls sideways on a phone"
    login(page)
    for path in APP_PAGES:
        page.goto(SITE + path)
        page.wait_for_function("() => document.body.innerText.trim().length > 150")
        page.wait_for_timeout(500)
        assert page.evaluate(check) <= 0, f"{path} scrolls sideways on a phone"


# ---------------------------------------------------------------- live cards: saved jobs follow the student
def test_saved_live_cards_and_stage_follow_the_student_to_a_new_device(new_page):
    email, token = register_user("Live Saver")
    entry = {"item": {"title": "React Intern", "url": "https://example.org/job/1", "source": "Test", "subtitle": "Acme"},
             "feed": "jobs", "status": "Applied", "updated": int(time.time() * 1000)}
    r = requests.put(f"{API}/library/tracker/", json={"saved": {"test:1": entry}}, headers={"Authorization": f"Bearer {token}"}, timeout=20)
    assert r.status_code == 200, r.text
    page = new_page()  # a "new device": nothing in its local storage yet
    login(page, email, PASSWORD)
    page.goto(SITE + "/discover")
    expect(page.get_by_role("tab", name="Saved (1)")).to_be_visible()
    page.get_by_role("tab", name="Saved (1)").click()
    expect(page.get_by_text("React Intern")).to_be_visible()
    stage = page.get_by_role("combobox", name="Application status")
    expect(stage).to_contain_text("Applied")
    stage.click()
    page.get_by_role("option", name="Interview").click()  # the change is pushed back to the server
    page.wait_for_timeout(2500)
    saved = requests.get(f"{API}/library/tracker/", headers={"Authorization": f"Bearer {token}"}, timeout=20).json()["saved"]
    assert saved["test:1"]["status"] == "Interview"


# ---------------------------------------------------------------- every route, desktop and phone: no runtime errors, no server errors, no sideways scrolling
ALL_ROUTES = ["/", "/about", "/contact", "/reviews", "/login", "/register", "/auth/reset", "/auth/callback", "/dashboard", "/dashboard/overview", "/learn", "/learn/ai",
              "/ai-brain", "/ai-mentor", "/career", "/discover", "/grow", "/build", "/connect", "/profile", "/no-such-page"]


def test_every_route_loads_cleanly_on_desktop_and_phone(page):
    problems = []
    own = (SITE, API.split("/api")[0])
    page.on("pageerror", lambda e: problems.append(f"{page.url}: script error: {e}"))
    page.on("console", lambda m: problems.append(f"{page.url}: console error: {m.text[:160]}") if m.type == "error" and m.location.get("url", "").startswith(own) else None)
    page.on("response", lambda r: problems.append(f"{r.url}: HTTP {r.status}") if r.url.startswith(API) and r.status >= 500 else None)
    login(page)
    for size in ({"width": 1280, "height": 800}, {"width": 390, "height": 844}):
        page.set_viewport_size(size)
        for path in ALL_ROUTES:
            page.goto(SITE + path)
            page.wait_for_function("() => document.body.innerText.trim().length > 20")
            page.wait_for_timeout(600)
            extra = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            if extra > 1:
                problems.append(f"{path} at {size['width']}px scrolls sideways by {extra}px")
    assert problems == [], "\n".join(problems)


def test_guide_opens_and_links_work(page):
    login(page)
    page.goto(SITE + "/guide")
    expect(page.get_by_role("heading", name="How to use Studify")).to_be_visible()
    page.click("summary:has-text('Learn: study and exams')")
    page.click("details[open]:has-text('Learn: study and exams') a:has-text('Open')")
    expect(page).to_have_url(re.compile(r"/learn"))


def test_policy_pages_open_without_login(page):
    for path, title in (("/help", "Help and support"), ("/cookies", "Cookie Policy"), ("/copyright", "Copyright Policy"), ("/accessibility", "Accessibility Statement"), ("/data-deletion", "Data Deletion"), ("/grievance", "Grievance Redressal"), ("/sitemap", "Sitemap")):
        page.goto(SITE + path)
        expect(page.get_by_role("heading", name=title, exact=True)).to_be_visible()
