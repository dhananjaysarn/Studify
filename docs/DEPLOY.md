> **Authoritative deployment: Vercel (website) + Render (API) - see [DEPLOY_VERCEL_RENDER.md](DEPLOY_VERCEL_RENDER.md).** This page describes the optional GitHub Pages mirror, which now only deploys when you start the workflow by hand.

# Deploy Studify (GitHub + Render, free tiers)

You will end up with two addresses:

| Part | Where it runs | Address |
|---|---|---|
| Website (React) | GitHub Pages | `https://YOUR-USERNAME.github.io/YOUR-REPO/` |
| API (Django) | Render | `https://studify-api.onrender.com` (Render shows the exact name) |

GitHub Pages only hosts static files, so the Django backend has to run somewhere else. This kit uses Render because `render.yaml` sets it up in one go.

## 1. Put the code on GitHub
```bash
cd studify
git init && git add . && git commit -m "Studify"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```
GitHub Pages is free for **public** repositories. A private repository needs a paid GitHub plan.

## 2. Start the backend on Render
1. Render dashboard → **New → Blueprint** → choose your repo. It reads `render.yaml` and creates the API and a Postgres database.
2. When asked for `CORS_ALLOWED_ORIGINS`, enter your Pages address **without a path**: `https://YOUR-USERNAME.github.io`
3. Wait for the first deploy. Open `https://YOUR-SERVICE.onrender.com/health/` — it should answer `{"status":"ok"}`.
4. Optional settings (Render → Environment): `GEMINI_API_KEY` for the AI features, `SUPABASE_URL` and `SUPABASE_JWT_SECRET` if you sign in with Supabase, `MONGODB_URI` if you use MongoDB.

## 3. Publish the website
1. GitHub repo → **Settings → Pages → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions → New repository secret**:
   - `VITE_API_URL` = `https://YOUR-SERVICE.onrender.com/api/v1`
   - (only if you use Supabase) `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
3. Push to `main` (or Actions → *Deploy frontend to GitHub Pages* → **Run workflow**). When it turns green, the address is shown on the run and under Settings → Pages.

## 4. Optional: alerts when Studify is closed
```bash
cd backend && python manage.py generate_vapid
```
Add the three printed values (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_CLAIMS_EMAIL`) to Render's environment and redeploy. Students then see the "Get alerts when Studify is closed" button in Connect.

## 5. Important before real students use it
- **Chat files and voice notes:** Render's free web service has no permanent disk, so files vanish on every redeploy. Use an S3-compatible bucket (Cloudflare R2 has a free tier): set `CHAT_FILES_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_ENDPOINT_URL`, and add `django-storages boto3` to `backend/requirements.txt`.
- **Free tier limits:** a free Render service sleeps when idle, so the first request after a quiet period can take about a minute. Free databases have time limits too. Check Render's current terms before relying on them.
- **Several server processes:** set `REDIS_URL` (and add `redis` to requirements) so typing indicators and rate limits are shared.
- **Moderators** need two-step sign-in (MFA) by default. That is intentional.
- Create your first admin: Render → Shell → `python manage.py createsuperuser`.

## Test it after deploying
1. Open the Pages address, create an account, sign in.
2. Connect → create a group → send a message, a voice note and a file.
3. Open the site in a second browser with another account, join through the invite link, and check that messages arrive.
