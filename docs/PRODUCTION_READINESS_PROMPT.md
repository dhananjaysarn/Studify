# STUDIFY — MASTER PRODUCTION-READINESS AUDIT & FIX PROMPT

Keep this prompt with the project. Give it to an engineer or an AI assistant before every release; `PRODUCTION_REPORT.md` is the answer to the last run.

Act as a senior full-stack engineer, DevSecOps engineer, and QA specialist. Inspect the entire existing Studify codebase and implement all required production-readiness fixes, not just recommendations.

1. Authentication
Verify and fix Email, Google, GitHub, MFA, email verification, password recovery, session handling, and authentication security.
2. Database
Verify PostgreSQL and MongoDB connections, schemas, migrations, data integrity, indexes, backup and restore procedures. Fix failures without data loss.
3. Infrastructure
Verify Redis caching and queues, persistent private file storage, upload permissions, storage security, and production configuration.
4. AI Integrations
Test every configured AI provider, API key configuration, provider fallback, timeouts, retries, rate limits, error handling, and user-friendly failure messages. Preserve all existing integrations.
5. Notifications
Verify push notification configuration, permission handling, subscription management, delivery, failures, and retry handling.
6. Frontend
Test every existing page and route for responsive design, mobile compatibility, accessibility, loading states, performance, and runtime errors.
7. Backend APIs
Audit API permissions, authentication, input validation, serializers, rate limits, error handling, CORS, CSRF, and security vulnerabilities.

Strict Execution Rules

* Inspect before editing. Fix root causes with minimal safe changes.
* Preserve 100% of existing pages, routes, modules, features, APIs, integrations, and functionality. Do not delete or replace working features.
* Keep Career, Discover, AI Brain/AI Mentor, and all existing modules accessible.
* Never expose, hardcode, or commit secrets. Preserve environment variable names and integration support. Rotate compromised credentials.
* Never modify production data destructively.
* Implement fixes in priority order: Critical → High → Medium → Low.
* Run builds, automated tests, migrations checks, API tests, and security checks.
* Fix failures and retest. Never claim a test passed unless it actually ran successfully.
* Do not waste credits on unnecessary redesigns, repeated scans, or new features.

Final Deliverable
Provide a concise report containing:

1. Issues found and fixes implemented.
2. Tests executed with actual results.
3. Remaining issues and blockers.
4. Required environment variables and deployment configuration.
5. Backup and recovery verification status.
6. Final production-readiness assessment with evidence.

Goal: Make the existing Studify application secure, reliable, fully functional, and production-ready without removing a single existing feature.
