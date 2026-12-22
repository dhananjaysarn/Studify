# Studify production-readiness report

Answer to `PRODUCTION_READINESS_PROMPT.md`. Every result below comes from a command that actually ran. Nothing that could not be run here is claimed.

## 1. Issues found and fixed

| Priority | Issue | Fix |
|---|---|---|
| Critical | Sign-in lockout could be bypassed: the client IP came from the first `X-Forwarded-For` entry, which the caller writes | One trusted helper `accounts/netutil.py`; only the entry added by our own proxy counts (`TRUSTED_PROXY_COUNT`, Render = 1). DRF `NUM_PROXIES` follows it. 2 tests |
| Critical | 5 vulnerable frontend packages (1 critical) and Django 6.1.1, Pillow, PyJWT, DRF with known CVEs | Upgraded: Django 6.1.4, Pillow 13.0.0, PyJWT 2.15.0, DRF 3.18.2, `npm audit fix`. `pip-audit` and `npm audit`: 0 vulnerabilities |
| High | `DEBUG` defaulted to ON and the public dev secret key was accepted | Default is OFF; production refuses to start with the dev key. `manage.py` (local work, tests) turns debug on, gunicorn does not. 3 tests |
| High | Email sign-up without a verification flag was treated as verified, so it could link to an existing account | Password sign-ups must prove the address; Google/GitHub keep their own assertion. 1 test |
| High | No backup or restore tooling existed | `npm run backup` (auto-verifies), `backup:verify`, `restore` (needs `--yes-overwrite`); checksums + row counts; PostgreSQL, SQLite, MongoDB, private files |
| High | Free-plan disk is wiped on restart, so uploaded files would be lost | `MEDIA_ROOT`, `PRIVATE_MEDIA_ROOT`, `BACKUP_DIR` configurable; render.yaml has the disk block ready (needs a paid plan) |
| High | Upload type was trusted from the browser | First bytes are checked (real PDF header, no binary in text). 3 tests |
| Medium | Push alerts were never retried; inline delivery closed the database connection | 3 tries for network, 429 and 5xx; 404/410 still forgets the subscription; connection closing only in the background thread. 3 tests |
| Medium | No protective headers on API answers | CSP `default-src 'none'`, frame-ancestors none, Permissions-Policy, COOP, `no-store` for signed-in requests. Test |
| Medium | N+1 queries: opportunities list 14 queries for 6 rows, dashboard 30 queries | Student skills read once per request; dashboard uses grouped counts (output identical to before). |
| Medium | Rate limits are per process without Redis | Startup warning, `redis` pinned, `REDIS_URL` documented |
| Low | Tests wrote uploads into the real media folder; one test depended on a developer's `.env` | Temp folders; test isolated from local keys |
| Low | Real AI keys had been placed in the project `.env` | `.env` shipped blank. Keys that were pasted into a chat must be treated as exposed: rotate them |

New automatic guard: `config/test_api_security.py` calls every API route anonymously with every method. Only the 8 intended public routes answer.

## 2. Tests executed (actual results)
- Backend, SQLite: 248 tests, OK (2 skipped).
- Backend, **PostgreSQL 16 + Redis** (real servers): 248 tests, OK (2 skipped). Migrations applied on PostgreSQL; `makemigrations --check`: no changes.
- `manage.py check --deploy` with production settings: 1 optional warning (HSTS preload, a deliberate choice).
- Frontend: type check OK, 70 unit tests OK, production build OK, `npm audit`: 0 vulnerabilities.
- Browser (real Chromium, real servers): 26 of 26 passed, including accessibility of every page and an every-route sweep on desktop and phone (no script errors, no server errors, no sideways scrolling).
- `pip-audit`: no known vulnerabilities.

## 3. Remaining issues and blockers
- Live AI providers could not be called from the build sandbox (no internet). Failover, retries, timeouts and error messages are tested with fakes and a local HTTP server. Run `npm run doctor:ai` once with real keys.
- Google / GitHub login, MFA, email confirmation and password reset are done by Supabase Auth. Token checking, MFA level, verified-email rules are tested (30 auth tests) but the live providers need your Supabase project: turn on "Confirm email", add the redirect URLs, set SMTP.
- Push delivery to real browsers needs your VAPID keys (`python manage.py generate_vapid`); logic and retries are tested with a fake push service.
- MongoDB: only tested with mock; no MongoDB server was available. Backup uses `mongodump` when installed; documents are also kept in PostgreSQL.
- Persistent uploads need a paid Render plan (or S3-style storage).
- Rotate any key that was ever shared in chat.

## 4. Environment variables and deployment
Required in production: `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `DATABASE_URL`, `TRUSTED_PROXY_COUNT` (1 on Render), `DJANGO_DEBUG=false`.
Recommended: `REDIS_URL`, `SUPABASE_URL` (+ `ENFORCE_PRIVILEGED_MFA=true`), at least two AI keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `CEREBRAS_API_KEY`, `OPENROUTER_API_KEY`, `NVIDIA_API_KEY`, `AI_COMPAT_*`; several keys per service allowed, comma separated), `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`, `MEDIA_ROOT`, `PRIVATE_MEDIA_ROOT`, `BACKUP_DIR`, `MONGODB_URI` (optional). Full list: `backend/.env.example`, `render.yaml`.

## 5. Backup and recovery verification (real PostgreSQL 16)
- `backup_data`: 76 tables, 669 rows written, then restored into a scratch database and every table matched.
- Wipe test: `TRUNCATE auth_user CASCADE` took the data from 669 rows and 1 user to 418 rows and 0 users. `restore_data --yes-overwrite` brought back 669 rows and 1 user.
- A backup with one changed file is refused (checksum). Restore without `--yes-overwrite` is refused.
- SQLite backup and verification: automated tests.
- Run it on your server after deploying: `npm run backup`, then schedule it (daily) and copy `backups/` off the server.

## 6. Assessment
Ready for a production launch on the verified paths: API security, database on PostgreSQL, Redis, backup and restore, push logic, all pages and routes. Launch checklist for the unverified live parts: Supabase settings, real AI keys, VAPID keys, persistent disk, scheduled backups, rotated keys.
