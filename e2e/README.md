# Browser tests (end to end)

Real Chromium clicking through the real app: sign-up and password rules, login, Grow, Profile, Career, Build
(including a two-student team workflow with invites, milestones, assigned tasks and discussion) and the Contact form.
The suite starts its own Django + Vite servers on ports 8765/5199 with a throwaway database, so it never touches your data.

```bash
pip install -r backend/requirements.txt -r e2e/requirements.txt
playwright install chromium
cd frontend && npm install && cd ..
pytest e2e -v
```
No internet for `playwright install`? Set `E2E_CHROMIUM_PATH=/path/to/chromium` (optional `E2E_CHROMIUM_ARGS='["--no-sandbox"]'`).
If Django lives in a virtualenv other than the one running pytest: `E2E_BACKEND_PYTHON=/path/to/python pytest e2e -v`.
Server logs: `studify-e2e-backend.log` / `studify-e2e-frontend.log` in your temp folder.
These tests run automatically on every push through `.github/workflows/e2e.yml`.
