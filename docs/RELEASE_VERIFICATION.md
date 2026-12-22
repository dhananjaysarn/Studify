# Studify release verification, 21 December 2026

## Verdict: NOT PRODUCTION-READY (mandatory checks have not run)
This replaces UPGRADE_2026-12-21.md where they differ.

## Blocker
The build machine has no route to PyPI or npm, and no PostgreSQL, Redis, MongoDB or Docker.
    $ pip download --no-deps Django==6.1.4   -> Name or service not known; no matching distribution
    $ npm view react@19.2.8 version          -> no output within 30 s
No build, project test suite, migration check, dependency audit or restore was run. Lockfile and requirements are unchanged.

## How to clear it
1. Push to a **new branch** and open a pull request (pushing main deploys).
2. The "Release gate" workflow (.github/workflows/release-gate.yml) runs on the pull request. It has never been executed, so expect to fix some things.
3. Add the SMTP and AI secrets, then Actions > Release gate > Run workflow for the live checks.

## Requested checks
| # | Check | Run here | Where it will run |
|---|---|---|---|
| 1 | Install dependencies | Blocked | all jobs |
| 2 | Builds, suites, audits, migrations | Not run | backend, frontend, browser |
| 3 | Linking, legacy tokens, MFA, passwords via API | Token verification only | config/test_release_gate.py (locally signed tokens, not live Supabase) |
| 4 | PDF permissions | Not run | test_release_gate.py |
| 5 | Redis outage, push retry, SSRF, logout | Partly (stand-ins) | test_release_gate.py, connect/tests.py, session.test.ts |
| 6 | SMTP and AI fallback | Not run | suite (fake providers); live job (needs secrets) |
| 7 | PostgreSQL and MongoDB restore | Only the localhost safety guard | scripts/restore_drill.sh |
| 8 | Storage, permissions, rate limits, logging | Admin lockout only | suite; persistent disk must be checked on the host |
| 9 | Responsive, accessibility, performance | Not run | browser job; Lighthouse report (no pass mark) |
| 10 | Fix critical/high | Done for what review found | rerun after the gate |

## Commands actually run, and results
| Command | Result |
|---|---|
| python3 test_backend.py (settings, database URL, key, cache; Django and Redis are stand-ins) | 8 passed |
| python3 test_push.py (stand-ins; redirect test uses real sockets and requests) | 6 passed |
| python3 test_more.py (real token verification with PyJWT 2.7.0, the project pins 2.15.0; admin lockout) | 3 passed |
| node fe.cjs (token source, password list, push keys; browser is a stand-in) | 5 passed |
| Parse all Python (261) and TypeScript (183) files | no syntax errors (not a type check or build) |
| restore_drill.sh against three non-local URLs | all refused |
| Pattern secret scan | no findings (not a full scanner) |
The first four harnesses live outside the project; the committed tests are the lasting ones.

## Security findings in this pass (fixed, API behaviour unexecuted)
| Severity | Finding | Fix |
|---|---|---|
| High | Accounts linked before the earlier fix kept a possibly hostile password | Cleared on any verified Supabase sign-in (non-staff) |
| High | Email/password login bypassed an account's MFA | Login and tokens refused for MFA accounts |
| Medium | /admin/ had no sign-in limit | 5 per name and address, 40 per address |
| Medium | Push sends followed redirects, bypassing the address check | Redirects disabled |

## Unresolved
- Every mandatory check above.
- Live Supabase (Google, GitHub, MFA, verification, recovery). Auth email is sent by Supabase, so the Django SMTP test does not cover it: test a real sign-up and reset.
- check_ai passes if any provider answers, including the keyless one: read its per-provider lines.
- Persistent disk or object storage on the host; bucket files are not in backups.
- Sign-in tokens in localStorage; DNS rebinding on push addresses; push queue is lost on restart; no uptime or error alerting.
- No password recovery without Supabase. REDIS_URL must be set by hand.

## Scores
None. No area has been independently verified end to end, so a number would not be evidence.
