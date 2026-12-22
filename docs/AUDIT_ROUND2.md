# Studify audit report (21 Dec 2026)

## Fixed in this round
| Issue | Fix | Proof |
|---|---|---|
| Posts and comments inside a private direct message could be read by any signed-in user through `/connect/posts/` and `/connect/comments/` | `connect/views.py` limits DMs to their members | test failed before, passes after |
| Query count grew with every row: habits, subjects, teamwork projects, milestones, tasks, comments | prefetch / select_related (`life`, `academics`, `teamwork`) | test failed before (habits: 20 queries), passes after |

Tests: `backend/config/test_access_and_queries.py`.

## Database
- PostgreSQL: 76 tables, 99 foreign keys, 90 unique and 33 check constraints, 263 indexes. No foreign key lacks a leading index.
- Migrations apply to an empty database; no model changes are pending.
- PostgreSQL holds ownership and checksums (`DocIndex`); MongoDB holds flexible documents, with a PostgreSQL fallback.
- `check_storage` against a local MongoDB: consistent (empty data set). Sync and outage behaviour are covered by tests.
- Restore drill: database, private file and MongoDB record recovered. Production data was not restored.

## Security and privacy
- Sweep of list/detail viewsets for cross-user access and unguarded relations: one real exposure (above). Other flags were shared catalogues, group content, reviews, or relations already validated.
- `MemberViewSet` was not covered by the sweep. Custom actions and plain API views were not swept.
- Account deletion code removes rows, uploaded files, chat messages, attachments and MongoDB documents, and retries if MongoDB is down.
- `pip-audit`, `npm audit`: no known vulnerabilities. This is not a penetration test.

## Features (automated tests, local)
| Area | Result |
|---|---|
| LEARN, GROW, BUILD, CONNECT, CAREER, OPPORTUNITIES, DISCOVER, AI Brain | backend, frontend and browser suites pass; not every screen or button is exercised |
| CARE (wellbeing, habits, expenses) | backend suite passes |
| AI providers, e-mail, Supabase, push on devices | fakes or local servers only; live services not verified |

## Results
- Backend: 274 tests, OK, 2 skipped (PostgreSQL + Redis). Frontend: 74 passed. Browser: 26 passed.
- Type check and build pass. Lint: 0 errors, 88 warnings.
- Redis stopped mid-run: cache calls fell back to process memory.
- Lighthouse mobile performance on the home page: 70-83 across runs on a shared test machine. Accessibility 100 (measured earlier).
  Deferring the hero video was tried and reverted (no measurable gain).

## Scores (judgement from the evidence above)
| Area | Score | Gap to 9 |
|---|---|---|
| PostgreSQL | 9 | met locally |
| Backend | 8.5 | sweep custom actions; load test |
| Student features | 8 | manual walk-through of every module |
| Frontend | 8 | mobile performance 90+ |
| MongoDB | 8 | verify against the real cluster |
| Security and privacy | 8 | independent penetration test |
| Redis | 8 | verify the hosted instance |
| Authentication | 7 | live Google, GitHub, e-mail, MFA, reset |
| AI | 7 | real keys; no token or cost tracking (only per-user rate limits) |
| Storage | 7 | persistent disk or S3; documents use local disk |
| Notifications | 7 | real Android and iPhone |
| Infrastructure and operations | 6 | deploy, CI run, monitoring, production restore |


## Round 2 (22 Dec 2026)
Added: route sweep test (every route refuses anonymous callers), bug fix for non-numeric member ids (500 -> 400), AI token/cost tracking and daily quota, per-part backup verification with encryption/retention/alerts, bucket-aware documents, optional ClamAV scan, JSON logs with request ids, `/health/ready/`, backup and uptime workflows, Pages deploy made manual.
Tests run: backend 301 OK (2 skipped); frontend 74 passed; type check and build pass; lint 0 errors, 33 warnings.
NOT verified: live Google/GitHub/MFA/e-mail, real AI keys, Redis/MongoDB hosted, Render deploy, Lighthouse, browser e2e, PostgreSQL-only backup path (pg_dump not run here). `pip-audit`: Pillow 13.0.0 CVE-2026-137940, no fix version listed.
Scores are NOT raised to 9.5: authentication, notifications, infrastructure and live AI need real services to be scored honestly.
