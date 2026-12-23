# Studify

Student platform: Learn, Grow, Connect, Build (teams, milestones, tasks, startup plan, files, hackathons), Career guidance + interview practice, Discover and an AI tutor.
Django API + React/Vite website. Login with email, Google or GitHub (Supabase).

## Folders
| Folder | What is inside |
|---|---|
| `frontend/src/pages` | One file per screen |
| `frontend/src/components` | Parts used by the screens |
| `backend/<name>` | One folder per feature (`ai`, `career`, `learning`, ...) |
| `scripts` | Run, check and push helpers |
| `docs` | Guides and reports |

## Run it (3 commands)
```bash
git clone <your repo> studify && cd studify
npm run dev          # first run installs everything, creates the database + demo account, starts backend and website
# open http://localhost:5173   login: demo@studify.app / StudifyDemo2026!
```
Needs Node 20+ and Python 3.10+. Something not working? `npm run doctor` finds the problem and says how to fix it.

## AI
Works out of the box through a free shared fallback. For fast, good answers add a free Gemini key
(https://aistudio.google.com/apikey) to `backend/.env` as `GEMINI_API_KEY=...`, then test it:
```bash
npm run doctor:ai    # sends one tiny real request to every AI provider and tells you exactly what to fix
```

## Push to GitHub (and deploy)
```bash
npm run push -- "what I changed"
```
Runs the quick tests, scans for leaked keys (refuses to push them), commits, pulls, pushes. Render and GitHub Pages then rebuild by themselves.
Afterwards check the live site: `npm run verify -- --api https://YOUR.onrender.com --site https://YOU.github.io/studify`

## All commands
| Command | What it does |
|---|---|
| `npm run dev` | Install + run everything locally |
| `npm run doctor` / `doctor:ai` | Find setup problems / test the AI for real |
| `npm run check:fast` | Quick safety net (~1 min) |
| `npm run check` | Every backend + frontend test and the build (~3 min) |
| `npm run test:e2e` | Real-browser tests (`pip install -r e2e/requirements.txt && playwright install chromium` first) |
| `npm run push -- "message"` | Safe commit + push |
| `npm run verify -- --api URL --site URL` | Test the LIVE deployment |

More, all in `docs/`: `DEPLOY.md` (hosting), `SOCIAL_LOGIN_SETUP.md` (Google/GitHub login), `FEATURES.md` (what the app does), `FINAL_NOTES.md` (what changed and was verified), `QA_AUDIT_REPORT.md` (quality audit), `PRODUCTION_REPORT.md` (security, backup and launch checklist), `PRODUCTION_READINESS_PROMPT.md` (the audit prompt to reuse before each release).

## Code map (frontend)
- `frontend/src/context/` - app state, split by area: `useProfileState` (sign in, profile, settings, notifications), `useStudyState`, `useCareerState`, `useAiChat`; `AppContext.tsx` only connects them. `appMappers.ts` turns server data into app types (unit-tested).
- `frontend/src/pages/` - one slim file per page. A big page has a folder next to it (`pages/learn/`, `discover/`, `aimentor/`) with its hook (`useXPage.ts`, state + handlers) and one component per tab or panel.
- `frontend/src/components/` shared pieces, `services/` API clients, `data/` static content.

## Backup and restore
`npm run backup` writes a verified backup to `backups/` (database, uploads, MongoDB if used). `npm run backup:verify -- backups/<folder>` proves it restores. `npm run restore -- backups/<folder> --yes-overwrite` replaces live data (back up first).
