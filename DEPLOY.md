# DEPLOY — DOLAS (formerly BOSS)

Everything below is copy-paste. Run it in this order and DOLAS will be running on a URL you can
open from your phone. **DOLAS uses real sign-in now** — see Step 3.

---

## Step 1 — Run the SQL migrations in Supabase (3 min)

1. Open **https://supabase.com/dashboard/project/cxhprqxeagyohooiilfc**
2. Left sidebar → **SQL Editor** → **New query**
3. Run each of these in order (copy the **whole file**, paste, **Run**):
   1. [`supabase/migrations/0001_boss_schema.sql`](supabase/migrations/0001_boss_schema.sql)
   2. [`supabase/migrations/0003_avatars.sql`](supabase/migrations/0003_avatars.sql)
   3. [`supabase/migrations/0004_post_exam_os.sql`](supabase/migrations/0004_post_exam_os.sql)
   4. [`supabase/migrations/0005_dolas_core.sql`](supabase/migrations/0005_dolas_core.sql) —
      the DOLAS data model: goals, development tracks, tasks, availability, calendar events,
      thought inbox, evidence library, reviews, behaviour events, assessments, opportunities.
   5. [`supabase/migrations/0006_fix_updated_at.sql`](supabase/migrations/0006_fix_updated_at.sql) —
      required bug fix: without it, every update to `study_sessions` fails with
      `record "new" has no field "updated_at"` (the 0001 trigger was attached to a
      table that never had the column). On a **fresh** project where 0001 was run
      after this fix landed, it simply finds nothing to repair.
4. The final query of each file prints a verification table. Every row must say
   `rls_enabled = true`.

(`0002` is only a repair patch for a failed 0001 — you can skip it on a clean run.)

## Step 2 — Get your keys (2 min)

**Supabase → Project Settings → API**

| Key | Where it goes | Secret? |
|---|---|---|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` | no (public) |
| `anon` / `publishable` key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | no (RLS + sign-in protect rows) |
| `service_role` / `secret` key | `SUPABASE_SERVICE_ROLE_KEY` | **yes — server only, scripts only** |

**LLM keys**: `GROQ_API_KEY` (primary), `GEMINI_API_KEY` (fallback), plus optional
`NVIDIA_API_KEY` / `OPENROUTER_API_KEY`. The app answers with whichever is configured first
and falls back automatically.

## Step 3 — Real authentication (NEW — the old app had none)

The old app identified you with a `BOSS_USER_ID` env var — anyone with the URL could read and
write your data. DOLAS signs you in properly:

1. Supabase → **Authentication → Users** → make sure your account exists (email + password).
   Use **Add user** if not. This is your DOLAS login.
2. Sign in at `/login` in the app with that email and password.
3. **One-time data migration** (only if you already have data under the old env-var id):
   open [`supabase/scripts/remap_legacy_user.sql`](supabase/scripts/remap_legacy_user.sql),
   check the two UIDs at the top (they are plain PL/pgSQL variables — no psql `\set`, the SQL
   editor cannot run that), paste the **whole file** into the SQL editor, **Run**, and read the
   `NOTICE` lines: pre-flight summary, per-table row counts moved, and the VERIFY section (no
   `LEFTOVER` lines may appear). Prerequisite: 0006 must be run first, or the `study_sessions`
   update aborts with `record "new" has no field "updated_at"`. Nothing is deleted; the legacy
   profile row stays as a backup.
   Alternative without the SQL editor: `npx tsx scripts/remap.ts --to <new-auth-uid>` from `web/`
   (uses the service key, update-only, aborts unless the target account is clean).
4. `BOSS_USER_ID` is now only used by the seed script. `npm run seed` automatically seeds the
   real auth account — if `BOSS_USER_ID` is stale it falls back to the single existing account
   and warns you; with several accounts pass `--uid` explicitly.

## Step 4 — Fill in `.env` locally (1 min)

```bash
cd web
cp .env.example .env.local   # then paste your keys into .env.local
```

`.env.local` is gitignored. Never commit it.

## Step 5 — Seed the board with who you are (1 min)

```bash
cd web
npm run seed
```

This pushes your master profile, all five real projects (MNUC Marketplace, DeVote, Vector One,
Rukwaro Autospares, the collaboration idea), 14 durable memories, the six exam units and the
five DOLAS development tracks. Re-runnable — it upserts.

## Step 6 — Tests and build (2 min)

```bash
cd web
npm test     # calendar/KPI math unit tests
npm run build
```

## Step 7 — Check it locally (1 min)

```bash
cd web
npm run build
npm start                # http://localhost:3000
```

## Step 8 — Push to Netlify (5 min)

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
