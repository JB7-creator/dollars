# DEPLOY — live link in about 15 minutes

Everything below is copy-paste. Run it in this order and BOSS will be running on a URL you can
open from your phone.

---

## Step 1 — Run the SQL in Supabase (2 min)

1. Open **https://supabase.com/dashboard/project/cxhprqxeagyohooiilfc**
2. Left sidebar → **SQL Editor** → **New query**
3. Open [`supabase/migrations/0001_boss_schema.sql`](../supabase/migrations/0001_boss_schema.sql),
   copy the **whole file**, paste it in, click **Run**.
4. The last statement in the file prints a table. Every row must say `rls_enabled = true`.
   If it does, your data is locked to your account only.

That script creates: `profiles`, `daily_blocks`, `reps`, `revenue`, `journal`, `memories`,
`chat_log`, `plans`, `study_sessions`, `exam_subjects`, `distraction_log`, `pipeline_state`,
`projects` — with Row Level Security, four policies per table, indexes, an FTS GIN index, an
`updated_at` trigger and a `search_transcripts()` function.

## Step 2 — Get your three keys (2 min)

**Supabase → Project Settings → API**

| Key | Where it goes | Secret? |
|---|---|---|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` | no (public) |
| `anon` / `publishable` key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | no (RLS protects rows) |
| `service_role` / `secret` key | `SUPABASE_SERVICE_ROLE_KEY` | **yes — server only** |
| **User UID** | `BOSS_USER_ID` | no (it's your account id) |

**User UID**: Supabase → **Authentication** → **Users** → click your email → copy the
**User UID** (a uuid). Single-user MVP: the app reads and writes as you, server-side, so the
service role key never reaches the browser.

> Sign up first if the Users list is empty: Authentication → Users → **Add user** → your email
> + a password. Use the same email for everything.

**LLM key**: https://console.groq.com/keys → create a key → `GROQ_API_KEY`.
Free tier, `openai/gpt-oss-20b` is the default and it answers in 3–10 s. Gemini
(`GEMINI_API_KEY` from https://aistudio.google.com/apikey) is the automatic second tier.

## Step 3 — Fill in `.env` locally (1 min)

```bash
cd web
cp .env.example .env      # then paste your keys into .env
```

`.env` is gitignored. Never commit it.

## Step 4 — Seed the board with who you are (1 min)

```bash
cd web
npm run seed
```

This pushes your master profile, all five real projects (MNUC Marketplace, DeVote, Vector One,
Rukwaro Autospares, the collaboration idea) and 14 durable memories. Re-runnable — it upserts.

## Step 5 — Check it locally (1 min)

```bash
cd web
npm run build
npm start                # http://localhost:3000
```

## Step 6 — Push to Netlify (5 min)

```bash
git init && git add -A && git commit -m "BOSS"
git remote add origin https://github.com/<you>/boss.git
git push -u origin main
```

Then in Netlify: **Add new site → Import an existing project** → pick the repo.
Netlify auto-detects `web/netlify.toml`:

| Setting | Value (already in `netlify.toml`) |
|---|---|
| Base directory | `web` |
| Build command | `npm run build` |
| Publish directory | `.next` |
| Node version | `22` |

Then **Site configuration → Environment variables** → add the same keys from Step 2
(`GROQ_API_KEY`, `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `BOSS_USER_ID`). Deploy.

Your link is `https://<something>.netlify.app` — it works from your phone, and only you can read
the data.

---

## Netlify or Vercel? You asked — here's the honest answer

**Vercel is the better home for this app, and it's not close.** It's the first-party platform for
Next.js: zero adapter, your API routes run exactly as written, function timeouts are configurable
well past 60 s (which matters because a weekly board review makes 7 LLM calls in sequence), and
Deploy Previews + instant rollback are the best in the business. If the 60-second synchronous cap
on Netlify ever bites you, moving to Vercel is a Git reconnect, not a rewrite — no schema change
is needed because your truth lives in Supabase, not in the host.

**Netlify is still fine** if you want it: Next 13.5+ is auto-detected via the maintained OpenNext
adapter, so no plugin and no `output: 'standalone'`. Two things to know: all API routes collapse
into **one** function, and that function has a hard, **non-configurable 60-second** ceiling
(`export const maxDuration` is inert there). Our single-advisor answers take 3–10 s, so it does
not bind you; a 7-advisor weekly review run through one request would. That's why `/api/ask`
answers one advisor at a time.

**Recommendation: import to both, keep Vercel.** Same repo, same env vars, 5 minutes each. The
schema, the RLS and the Supabase URL are all host-independent, so you lose nothing by switching.

**The long-term answer is a $5 VPS** (Hetzner/Railway/Fly) running `next build && next start`.
That gets you the Python brain back (`boss-agent/` stays the local version of the same brain),
unlimited request duration, and the whole Supabase stack in Docker. It's the strongest
architecture for a personal agent — and the worst one for this weekend, because you own TLS,
uptime, backups and the day the box dies.

## Cost

| Item | Cost |
|---|---|
| Netlify / Vercel free tier | $0 |
| Supabase free tier | $0 (pauses after a week of inactivity — open the site to wake it, or $25/mo Pro) |
| Groq free tier (`openai/gpt-oss-20b`) | $0 (≈30 req/min, generous enough for daily use) |
| Gemini free tier | $0 (second tier only) |
| **Total** | **$0/month** |

The only real risk is Supabase Free pausing after ~7 days with no requests. If that happens,
open the site once and it wakes up.

## What the app does without any keys

Nothing breaks: `/api/state` still reads the local Python brain, so `localhost:3000` keeps working
as a fully local command centre. The deployment just moves the brain into TypeScript route
handlers and the memory into Supabase Postgres.
