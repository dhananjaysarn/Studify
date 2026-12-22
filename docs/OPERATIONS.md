# Operations (new in this round)

| What | How |
|---|---|
| Deep health | `GET /health/ready/` (200 ok/degraded, 503 database down). `/health/` stays the fast Render check |
| Logs | JSON lines with `request_id`; `LOG_FORMAT=text`, `LOG_LEVEL`, optional `SENTRY_DSN` |
| Backup | `python manage.py backup_data` (set `BACKUP_PASSPHRASE`, `BACKUP_KEEP`, `BACKUP_ALERT_WEBHOOK`); daily via `.github/workflows/backup.yml` |
| Verify | `python manage.py verify_backup <folder>`: database, files, MongoDB tested separately; "NOT VERIFIED" when a part cannot be restored here |
| Files in S3 | set `CHAT_FILES_BUCKET`, then `python manage.py move_documents_to_bucket`; enable bucket versioning (not in backups) |
| AI cost | `GET /api/v1/ai/usage/` (own) or `?scope=all` (admin); `AI_DAILY_TOKEN_QUOTA`, `AI_PRICE_<PROVIDER>_IN/OUT` |
| Virus scan | `CLAMD_HOST` (+`CLAMD_PORT`, `CLAMD_FAIL_CLOSED`) |
| Uptime | `.github/workflows/uptime.yml` with repo variables `API_URL`, `SITE_URL` |
