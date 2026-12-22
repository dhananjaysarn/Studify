# Google, GitHub (and more) login with Supabase

The code is finished and tested (buttons on Login + Register, OAuth redirect, token check in Django).
It only needs the settings below. Your Supabase project: **studify** (ref `hymzgjvaomkvtduhnfty`, region ap-south-1).

## 1. GitHub repo secrets  (Settings > Secrets and variables > Actions)
| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://hymzgjvaomkvtduhnfty.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `sb_publishable_Z5daEwy7R60qnKm1HjDuQw_yxhKiLn7`  (public key, safe in the browser) |
| `VITE_API_URL` | `https://studify-api-7ooh.onrender.com/api/v1` |

Optional *variable* (Variables tab): `VITE_AUTH_PROVIDERS` = `google,github` (default). Add `discord,azure,linkedin_oidc` only after enabling them in step 3.
Then re-run the "Deploy frontend" workflow.

## 2. Render (studify-api) environment
- `SUPABASE_URL` = `https://hymzgjvaomkvtduhnfty.supabase.co`
- `SUPABASE_JWT_SECRET` = only needed if Supabase signs tokens with the legacy HS256 secret (Supabase > Project Settings > JWT Keys). New projects use asymmetric keys and need nothing.
- `CORS_ALLOWED_ORIGINS` = your site origin, e.g. `https://dhananjaysarn.github.io`

## 3. Supabase dashboard
**Authentication > URL Configuration**
- Site URL: `https://dhananjaysarn.github.io/studify/`
- Redirect URLs (add all): `https://dhananjaysarn.github.io/studify/auth/callback`, `.../auth/reset`, `.../login`, and `http://localhost:5173/**` for local testing.

**Authentication > Providers** (the callback URL you give each provider is always):
`https://hymzgjvaomkvtduhnfty.supabase.co/auth/v1/callback`
- **Google**: Google Cloud Console > APIs & Services > Credentials > Create OAuth client ID (Web application). Paste Client ID + Secret into Supabase.
- **GitHub**: github.com > Settings > Developer settings > OAuth Apps > New. Homepage = your site, callback = URL above. Paste Client ID + Secret.
- Optional: Discord, Microsoft (azure), LinkedIn (OIDC) work the same way.

## 4. MongoDB
Social-login accounts are stored by Django in the main database (Postgres on Render). MongoDB is the secondary document store;
if it is unreachable the app automatically falls back to Postgres, so login never depends on it.
To actually use your Atlas cluster: set `MONGODB_URI` (+ `MONGODB_DB=studify`) on Render, and in Atlas > Network Access allow Render
(your project's access list currently only has 4 personal IPs, so Render is blocked; add `0.0.0.0/0` or Render's outbound IPs).

## 5. First admin
Sign in once with Google/GitHub, then promote yourself: `python manage.py bootstrap_super_admin` (see DEPLOY.md). Admin actions also need MFA.
