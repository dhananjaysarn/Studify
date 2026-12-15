# Studify FINAL – what was verified and fixed

## Run it
Backend:  cd backend && python -m venv .venv && .venv/bin/pip install -r requirements.txt
          cp .env.example .env && python manage.py migrate && python manage.py seed_demo_student && python manage.py runserver
Frontend: cd frontend && npm install && VITE_API_URL=/api/v1 npm run dev   (proxy forwards /api to Django on :8000)
Demo login: demo@studify.app / StudifyDemo2026!

## Fixed in this build
1. Existing records could not be edited/deleted after a page reload (ids were loaded as "" because the API sends numbers).
   Added idText() in AppContext. This also removed the React "two children with the same key" warnings.
2. Contact page posted to /api/v1/contact/ which did not exist -> added ContactMessage model, public rate-limited endpoint,
   Django admin view and tests (migration accounts/0005).
3. Certificates: adding one no longer fires PATCH /certifications// 404s.

## Changes in the second round
4. Career page reworked (it duplicated Grow and Learn). New tab "Guidance & jobs": pick a target role, see skill readiness,
   skills you have / still need, concrete next steps, and the 6 best-matching job/internship recommendations scored against
   your own skills. Resume and "All opportunities" tabs are kept; /career?tab=opportunities links still work.
5. New connection banner: the site now says clearly when VITE_API_URL is missing, when the free Render server is waking up,
   or when it cannot be reached (wrong CORS origin). Before, everything just silently failed.

6. Faster first load: every page now loads on demand (React.lazy). Main JS 1,107 KB -> 490 KB.
7. Profile "About" now shows on the Profile page (it was saved but never displayed).
8. Password rules simplified everywhere (Register, Reset password, backend): ONLY one small letter, one capital letter,
   one number and one special symbol. No minimum length, no common-password or similarity checks. Register shows a live checklist.
   Also removed two hidden client-side length checks that blocked short passwords silently.
9. Social login: Google + GitHub buttons on Login/Register (Discord, Microsoft, LinkedIn available via VITE_AUTH_PROVIDERS). Fixed OAuth/email/reset/invite
   links so they work on GitHub Pages sub-paths (/studify/). Setup values and steps: SOCIAL_LOGIN_SETUP.md.
10. BUILD module finished: project workspace with tasks (3-column board, assign to teammates, due dates, milestones),
    milestones with progress, team (invite by email or Studify ID, accept/decline, remove/leave), discussion thread,
    notifications for invites and assigned tasks. New Django app `teamwork` (migration 0001, 10 tests). Owners manage
    milestones/members; members add/move tasks and chat; outsiders get 404.
11. Dead demo/mock code removed (mockData.ts, DemoBanner, 32 mock branches in AppContext). The app now always uses the real
    backend. Main JS 490 KB -> 431 KB.
12. Error messages from the server now reach the user (the API client used to show only "Request failed (400)" for some errors).
13. Automated browser tests: `pytest e2e -v` (10 tests, real Chromium, own throwaway servers/DB). Runs in CI (.github/workflows/e2e.yml).
14. `python scripts/verify_live.py --api https://YOUR.onrender.com --site https://YOU.github.io/studify` checks the LIVE site:
    server up, CORS, latest code deployed, website built with the right API/Supabase URLs, register/login/CRUD, team API, AI.

15. Build > Plan tab: shared startup plan per project (problem, target users, solution, business model, MVP, pitch, next 30 days),
    completeness meter and "Get AI feedback". Backend: teamwork.ProjectPlan (migration 0002), everyone on the project can edit.
16. Frontend unit tests (Vitest, 29 tests): `cd frontend && npm test`. Found and fixed a real bug: "cyber security" did not match
    the Cybersecurity role in Career guidance.
17. GitHub Actions CI (.github/workflows/ci.yml): migration check + 165 backend tests, typecheck, unit tests and build on every push.
18. AI made reliable: Google retired gemini-2.5-flash (default before) and older models, so the chain is now
    gemini-3.5-flash-lite -> gemini-2.5-flash-lite -> gemini-3.8-flash (change with AI_MODEL / AI_FALLBACK_MODELS).
    Real request timeouts (AI_TIMEOUT_SECONDS=25) and a total time budget (AI_TOTAL_BUDGET_SECONDS=45) so a slow provider never
    hits the web server's limit; a rejected key is skipped for 10 minutes instead of slowing every request; the status endpoint no
    longer burns AI quota on every visit; `python manage.py check_ai` (or `npm run doctor:ai`) tests each provider for real and says what to fix.
    25 AI tests. render.yaml now has GEMINI_API_KEY / AI_MODEL / SUPABASE_URL / MONGODB_URI and gunicorn --timeout 90.
    If your live Render service was created by hand, set its Start Command to the one in render.yaml and add GEMINI_API_KEY.
19. AI chat in the website: the question is no longer lost when the AI fails (it returns to the box with a clear message), the
    "typing" indicator now lasts until the answer arrives, and rate limits get their own message. 3 browser tests.
20. One-command tooling: `npm run dev | doctor | doctor:ai | check | check:fast | test:e2e | push | verify` and README.md.
    `npm run push` refuses to push keys/.env, runs tests, commits, pulls, pushes.
21. Build now also has Files (share up to 2 MB per file, stored in the database so Render redeploys never delete them) and Hackathons
    (deadline countdown, status, notes). Career has Interview practice back: 13 role-specific questions, hints, timer, progress, AI feedback.
22. Security: login pauses for 15 minutes after 5 wrong passwords for the same email from the same IP (and after 40 from one IP),
    so a stranger cannot lock the real owner out; registration is rate limited; the login page shows the pause message.
23. Accessibility: automated axe scans find 0 problems on every page and every Build tab (was 5 kinds). Fixed colour contrast in the
    theme, links ignoring Tailwind text colours, unnamed dropdowns, progress bars, tab lists, mismatched labels; added a skip-to-content
    link; touch targets are at least 36px on phones. No page scrolls sideways at 375px.
24. Home.tsx split from 821 lines into 7 section components (rendered HTML verified identical).
25. Tests: 190 backend, 35 unit, 22 real-browser (accessibility, phone layout, lockout, files, hackathons, interview, team workflow, AI chat).

## If the live site shows "everything fails" check these in order
1. GitHub repo -> Settings -> Secrets -> Actions: VITE_API_URL = https://YOUR-SERVICE.onrender.com/api/v1  (with /api/v1, no trailing slash). Re-run the Pages workflow after changing it.
2. Render -> Environment: CORS_ALLOWED_ORIGINS = https://YOUR-USERNAME.github.io (no path, no trailing slash); DJANGO_SECRET_KEY set; DJANGO_DEBUG=false; DJANGO_ALLOWED_HOSTS includes .onrender.com.
3. Render -> Events: a new deploy must appear after your git push (Auto-Deploy on, branch main). Open https://YOUR-SERVICE.onrender.com/health/ - it must say ok.
4. The demo user only exists locally. On Render create an account on the Register page, or run: python manage.py seed_demo_student in the Render shell.
5. Optional: GEMINI_API_KEY on Render for the AI features.

## Verified (backend tests 190 OK + 35 unit tests + 22 browser tests; live API CRUD; real-browser UI run)
Add / update / delete OK: projects, skills, certifications, tasks (toggle too), goals, habits, subjects, timetable,
attendance, results, assignments, roadmap, notes, materials, exams, notifications, saved papers, documents, papers,
applications, career profile/resume, profile, study groups, reviews, contact form, opportunity save/unsave.
Needs your keys / internet (not testable offline): AI Brain / AI tools (Gemini key), Live feeds/jobs, Supabase login.

## Notes
- backend/.env, db.sqlite3, node_modules, .venv, dist and .git are NOT in this zip (they were most of the old 113 MB).
- Leftover demo/mock-data code paths (data/mockData.ts, api.isMockMode) are still in the source. They are unused when VITE_API_URL is set; removing them is a good future cleanup.
