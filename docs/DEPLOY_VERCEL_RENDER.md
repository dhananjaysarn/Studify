# Deploy: GitHub + Render (API) + Vercel (website)

ZIP and `.env` files do **not** configure hosting. Set values in the Render and Vercel dashboards; keep the ones already there.

## Render (existing web service: check these in Settings)
| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate --noinput` |
| Start Command | `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --threads 8 --worker-class gthread --timeout 90` |
| Health Check Path | `/health/` |
| Python | `.python-version` says 3.12. A `PYTHON_VERSION` variable overrides it: it must be 3.12 or newer |

**Do not create or sync a Blueprint for a service you set up by hand.** `render.yaml` would create new resources.
If your service already IS Blueprint-managed, pushing `render.yaml` syncs it: check that `DATABASE_URL` and other values in the file match what you want first.

## Vercel
Root Directory `frontend` (uses `frontend/vercel.json`) or the repo root (uses `vercel.json`). Both work.
Framework: Vite. Install: `npm ci`. Build: `npm run build`. Output: `dist` (from `frontend`). Node: 22.x.
Variables are baked in at build time, so **redeploy after changing one**.

## Variables: Vercel
| Name | Needed | Value |
|---|---|---|
| `VITE_API_URL` | yes | `https://YOUR-SERVICE.onrender.com/api/v1` (production build fails without it) |
| `VITE_SUPABASE_URL` | for Google/GitHub/MFA | same project as `SUPABASE_URL` |
| `VITE_SUPABASE_ANON_KEY` | with the above | anon key only, never `service_role` |
| `VITE_AUTH_PROVIDERS` | no | default `google,github` |

## Variables: Render
| Name(s) | Needed | Purpose |
|---|---|---|
| `DJANGO_SECRET_KEY` | yes | keep the existing one |
| `DJANGO_DEBUG` | yes | `false` |
| `DJANGO_ALLOWED_HOSTS` | custom domain only | the Render host is added automatically |
| `CORS_ALLOWED_ORIGINS` | yes | your Vercel address, comma separated for more |
| `DATABASE_URL` | yes | PostgreSQL |
| `TRUSTED_PROXY_COUNT` | yes | `1` |
| `SUPABASE_URL` | for Supabase sign-in | `SUPABASE_JWT_SECRET` only for legacy HS256 projects |
| `MONGODB_URI`, `MONGODB_DB` | no | Atlas must allow Render |
| `REDIS_URL` | recommended | shared rate limits (2 workers) |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL`, `EMAIL_USE_TLS`, `EMAIL_USE_SSL` | for Django mail | sign-up/reset mail is set up in Supabase |
| `GEMINI_API_KEY`, `NVIDIA_API_KEY`, `GROQ_API_KEY`, `CEREBRAS_API_KEY`, `OPENROUTER_API_KEY`, `AI_COMPAT_URL`, `AI_COMPAT_KEY`, `AI_COMPAT_MODEL` | any one | AI providers |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_CLAIMS_EMAIL` | for push | |
| `CHAT_FILES_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_ENDPOINT_URL`, `AWS_S3_REGION_NAME` | for S3 | chat files |
| `MEDIA_ROOT`, `PRIVATE_MEDIA_ROOT`, `BACKUP_DIR` | with a disk | paths on a persistent disk (free plan has none) |
| `YOUTUBE_API_KEY`, `STACKEXCHANGE_KEY`, `GITHUB_TOKEN`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `LIBRARY_MAILTO` | no | library and jobs |

Common wrong names: `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `MONGO_URI`, `SMTP_HOST`, `VITE_BACKEND_URL` are **not** read.

## Supabase (Authentication > URL Configuration)
- Site URL: your Vercel address
- Redirect URLs: `https://YOUR-SITE/auth/callback`, `https://YOUR-SITE/auth/reset`, `https://YOUR-SITE/login`
- Keep **Confirm email** ON. Google and GitHub apps use the Supabase callback URL shown on each provider page.

## Note
`.github/workflows/deploy-frontend.yml` publishes to GitHub Pages. If you only use Vercel, disable it in GitHub > Actions.
