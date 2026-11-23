# Free deployment: Vercel + Render + Neon

This runs PolyPilot at $0 using three free tiers:

```
Browser ─► Vercel (frontend, HTTPS) ──/api, /health──► Render (FastAPI, Docker) ──► Neon (PostgreSQL)
```

Vercel proxies `/api` to Render, so the browser only ever talks to one origin. Session cookies stay
first-party, and no CORS or third-party-cookie problems come up.

## What works and what doesn't on the free tier

| Feature | Free deployment |
|---|---|
| Sign in (email/password, optional Google) | ✅ |
| AI generation (statement, solutions, validator, generator, editorial) | ✅ runs inside the API |
| AI API keys, Polygon credentials, problem editing | ✅ |
| Polygon upload / commit / build | ✅ |
| **Verification** (compile, validator, differential, stress) | ❌ needs the Docker worker; runs stay *queued*, and the top bar shows **Worker offline** |
| Forgot-password emails | only if you add SMTP settings |

Limits you will notice:
- **Render free sleeps after ~15 minutes idle.** The first request afterwards takes up to about a
  minute. If the first page load shows an error, wait and refresh.
- Neon free suspends the database when idle; it wakes in about a second.
- Render free has no shell, so you create accounts from your own computer (step 4).

To get verification as well, run the worker on any machine with Docker, including your own computer,
pointed at the same Neon database. See "Optional: run verification" below.

## 1. Database: Neon

1. Sign up at <https://neon.tech> → **New project** (Postgres 16, a region near Render's *Oregon*).
2. **Connect** → turn **Connection pooling OFF** (the API sets a per-connection statement timeout that
   the pooler rejects) → copy the connection string. It looks like
   `postgresql://user:password@ep-xxxx.us-west-2.aws.neon.tech/neondb?sslmode=require`.

## 2. Generate the encryption keys

On your computer, in the repository:

```bash
cd backend
.venv/bin/python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"   # → AI_CREDENTIALS_KEY
.venv/bin/python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"   # → POLYGON_CREDENTIALS_KEY
```

Keep them private. Losing them makes saved API keys and Polygon credentials unreadable.

## 3. Backend: Render

1. Push the repository to GitHub.
2. Sign up at <https://render.com> with GitHub → **New → Blueprint** → choose this repository.
   Render reads `render.yaml` and proposes the `polypilot-api` web service on the free plan.
3. Fill in the values it asks for. You don't know the Vercel URL yet, so use a placeholder for now
   and fix it in step 6:

| Variable | Value |
|---|---|
| `DATABASE_URL` | the Neon connection string |
| `PUBLIC_APP_URL` | `https://polypilot.vercel.app` (placeholder) |
| `CORS_ORIGINS` | `["https://polypilot.vercel.app"]` (placeholder) |
| `AI_CREDENTIALS_KEY`, `POLYGON_CREDENTIALS_KEY` | the keys from step 2 |
| `GEMINI_API_KEY` | optional shared key; leave empty so every user adds their own |

4. **Apply**. The first build takes a few minutes. Migrations run automatically on start
   (`RUN_MIGRATIONS_ON_START=true`).
5. Note the service URL, e.g. `https://polypilot-api.onrender.com`. Open `…/health/ready`; it should
   show `"status":"ready"`.

## 4. Create your account

Registration is closed by default (`REGISTRATION_OPEN=false`). Create your user from your computer,
pointed at Neon:

```bash
cd backend
DATABASE_URL='postgresql://…neon.tech/neondb?sslmode=require' .venv/bin/python -m app.cli create-user --email you@example.com
```

To allow public sign-up instead, set `REGISTRATION_OPEN=true` on Render.

## 5. Frontend: Vercel

1. If Render's URL is **not** `https://polypilot-api.onrender.com`, replace that host in the
   three rewrites in `frontend/vercel.json`, then commit and push.
2. Sign up at <https://vercel.com> with GitHub → **Add New → Project** → import this repository.
3. Set **Root Directory** to `frontend`. Vercel detects Vite; `vercel.json` sets the build command and
   output directory. No environment variables are needed.
4. **Deploy**, then note the URL, e.g. `https://polypilot-xyz.vercel.app`.

## 6. Point the backend at the real frontend URL

On Render → `polypilot-api` → **Environment**:
- `PUBLIC_APP_URL` = your Vercel URL
- `CORS_ORIGINS` = `["<your Vercel URL>"]`

Save. Render redeploys. Then open the Vercel URL and sign in.

## Optional extras

- **Google sign-in:** create an OAuth client (see `docs/DEPLOYMENT.md`) with redirect URI
  `<your Vercel URL>/api/v1/auth/google/callback`. Set `GOOGLE_CLIENT_ID` and
  `GOOGLE_CLIENT_SECRET` on Render.
- **Password-reset emails:** set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and
  `SMTP_FROM` on Render (e.g. a free Brevo or Resend SMTP account).
- **Custom domain:** add it in Vercel → Domains, then update `PUBLIC_APP_URL` and `CORS_ORIGINS`.

## Optional: run verification on your own machine

The worker needs only Docker and the database. It opens no ports, so it can run on your computer
while the rest stays on the free hosts:

```bash
docker build -t polypilot-sandbox:latest backend/sandbox
cd backend
DATABASE_URL='postgresql://…neon.tech/neondb?sslmode=require' .venv/bin/python -m app.worker
```

While it runs, the top bar shows **Worker online** and queued runs execute. Untrusted solution code
runs in locked-down sandbox containers on that machine, so only use a machine you're comfortable
with.

## Updating

Push to `main`. Render and Vercel both redeploy automatically, and new migrations run when the API
starts.
