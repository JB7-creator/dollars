# Hosting on Netlify + Supabase — Architecture, SQL, and Cost

> For BOSS-1 (`C:\Users\BILLY\Downloads\dollars`). Verified against Netlify, Supabase,
> Groq and Google docs on 2026-11-08. Every number below is quoted from a doc page; the
> few places where a number is not published are marked **verify before relying on this**.
>
> Length note: this file runs past the 300–500 line target on purpose — §5 embeds the
> complete, copy-pasteable SQL migration verbatim, as the brief requires.
> Assumes the Supabase-managed `anon` / `authenticated` Postgres roles exist (they do on
> every Supabase project); plain self-hosted Postgres without those roles will error on
> the `revoke` statements.

## 0. The decision in one table

| Question | Answer |
|---|---|
| Where does the app run? | **Netlify** (auto-detected Next.js 15 + OpenNext adapter v5). No plugin, no `output: 'standalone'`. |
| Where does the data live? | **Supabase Postgres**, one project, RLS on every table. |
| Where do keys live? | Netlify env vars, `Functions` scope only. Never `NEXT_PUBLIC_*`, never `netlify.toml`. |
| Can the Python brain stay? | Not on Netlify. The brain gets ported to TypeScript inside route handlers; local Python stays for offline use. |
| Long LLM calls (10–120 s)? | Synchronous functions are capped at **60 s, not configurable**. Keep calls short, or use a background function + polling. |
| Monthly cost, one heavy user | **$0–3/mo** (Netlify free, Supabase free, Gemini free or ~$1 Groq). |

---

## 1. What actually breaks on Netlify today

`web/lib/boss.ts` does this:

```ts
const exec = promisify(execFile);
const { stdout } = await exec(path.join(AGENT_DIR, ".venv", "Scripts", "python.exe"),
  ["cli.py", ...args], { cwd: AGENT_DIR, timeout: 240_000 });
```

Three separate problems on Netlify:

1. **The sibling directory does not exist.** Netlify builds your site from the repo/base
   directory. `path.resolve(process.cwd(), "..", "boss-agent")` is not part of the deploy,
   so `AGENT_DIR/.venv/Scripts/python.exe` does not exist in the function.
2. **No Python, no venv.** Functions are Node runtimes built from your `package.json`.
   The build image can install Python, but the *functions* runtime is Node.
3. **A 240 s child process cannot finish.** Netlify's synchronous function limit is
   **60 seconds** (see §2), so even if Python were there, the job would be killed.

**Target architecture.** Next.js 15 App Router on Netlify + Supabase Postgres + LLM calls
made with plain `fetch` (OpenAI-compatible endpoints) from inside route handlers. Keys stay
server-side. The existing SQLite brain keeps working locally and becomes the *sync* path
into Postgres, not the *read* path.

---

## 2. Netlify + Next.js 15: the specifics (verified)

### 2.1 You do **not** need `@netlify/plugin-nextjs` or `output: 'standalone'`

Netlify auto-detects Next.js **13.5 and later** and provisions the **OpenNext "Next.js
adapter v5"** with zero configuration. Docs explicitly recommend *not* pinning the adapter
version so it updates itself each build
(<https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview>).
`@netlify/plugin-nextjs` is the pinning mechanism and the legacy path — adding it opts you
out of automatic adapter updates. `output: 'standalone'` is a self-hosting setting; the
documented build settings for an SSR/hybrid Next.js site are simply:

- **Build command:** `next build`
- **Publish directory:** `.next`

### 2.2 How your API routes map to functions (this is the part people get wrong)

The adapter provisions **one** serverless Netlify Function that handles *SSR, ISR, PPR,
route handlers / API routes, and Server Actions*, plus one Edge Function for middleware.
Static assets are served from the CDN. Your `app/api/ask/route.ts` does **not** become its
own function — it is a route inside the single server handler.

Two consequences:

- `export const maxDuration = 300` (currently in `app/api/ask/route.ts` and
  `app/api/pipeline/route.ts`) is a **Vercel** route-config hint. Netlify's docs list no
  support for it; the synchronous ceiling stays 60 s. Delete the exports so you are not
  fooled, or leave them — they are inert either way.
- You cannot add `export const config` to the adapter's *generated* function files, so
  per-function tuning (memory, region, background) must be done in the Netlify UI or
  `netlify.toml`, not in the route handler.

### 2.3 `netlify.toml` for this repo

The repo root is a monorepo (`web/`, `boss-agent/`, `agent-blueprint/`), so set `base` and
keep everything relative to it:

```toml
# C:\Users\BILLY\Downloads\dollars\netlify.toml
"$schema" = "https://open-api.netlify.com/netlify.schema.json"

[build]
  base    = "web"          # package.json lives here; command + publish resolve against it
  command = "npm run build"
  publish = ".next"        # documented publish dir for an SSR/hybrid Next.js site

[build.environment]
  NODE_VERSION = "22"      # pin the build (and therefore the functions) Node version

[functions]
  node_bundler = "esbuild"

# Non-secret runtime config only. Never put API keys in here.
[context.production.environment]
  BOSS_PROVIDER = "gemini"
  BOSS_MODEL    = "gemini-3.8-flash"

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options        = "DENY"
    Referrer-Policy        = "strict-origin-when-cross-origin"
    X-Content-Type-Options = "nosniff"
```

Also add a `.nvmrc` in `web/` containing `22`. Node version resolution: the UI setting is
overridden by `NODE_VERSION`, `.node-version`, or `.nvmrc`; the **functions** runtime
follows the build Node version by default (and can be forced with `AWS_LAMBDA_JS_RUNTIME`,
settable only via UI/CLI/API — not `netlify.toml`). Redeploy after any change.

### 2.4 Exact function limits (from Netlify's function-configuration doc)

| Setting | Default | Configurable? |
|---|---|---|
| Synchronous execution limit | **60 seconds** | **No** |
| Scheduled execution limit | 30 seconds | No |
| Background execution limit | 15 minutes | No |
| Buffered request/response payload | 6 MB | No |
| Streamed response payload | 20 MB | No |
| Background request/response payload | 256 KB | No |
| Region | `cmh` (Ohio) | Yes (Pro+) |
| Memory | 1024 MB | Yes (Pro+, up to 4096 MB) |

Free-tier headroom (legacy Free/Starter plans): **125k function invocations per site per
month**, 100 GB bandwidth, 300 build minutes. One user doing 50 LLM calls/day ≈ 1,500
invocations/month — you are 80× under the limit.

### 2.5 Environment variables — the rules that keep keys server-side

- Set them in the **Netlify UI, CLI, or API** — not in `netlify.toml` (TOML values are
  committed to git and cannot be scoped per deploy context).
- `NEXT_PUBLIC_*` is **inlined into the browser bundle at build time**. Anything without
  the prefix is server-only and invisible to the browser. This is the whole "keep keys
  server-side" mechanism.
- For a variable to be readable at function *runtime* its scope must include **Functions**;
  to be readable during the *build* it must include **Builds**.

---

## 3. The 60-second problem, and the three honest fixes

Your LLM calls are 10–120 s. Only the sub-60 s ones can be synchronous.

**Fix 1 — make the call fast (do this first, it usually suffices).**
Groq's `openai/gpt-oss-20b` runs ~1000 tok/s. A 1,500-token reply is ~1.5 s of generation.
Cap `max_tokens`, and send the persona + retrieved memories, not the whole transcript.
Log the p50/p95 latency of `/api/ask` for a week before adding complexity.

**Fix 2 — client-side timeout + retry.** `AbortController` at 55 s, then a visible
"advisor is still thinking — retrying" state. Cheap, and it makes the failure legible.

**Fix 3 — background function + polling (only if you genuinely need >60 s).**
A background function returns **`202` immediately and no body**, so results must be
persisted out-of-band and polled. Because the Next.js server function cannot be flipped to
background mode via `netlify.toml` without breaking every other route, use a standalone
function in `web/netlify/functions/`:

```ts
// web/netlify/functions/ask-bg.mts   -- background: true in config
export const config: Config = { background: true };

export default async (req: Request) => {
  const { jobId, persona, message } = await req.json();
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
               "Content-Type": "application/json" },
    body: JSON.stringify({ model: "openai/gpt-oss-20b",
                           messages: [{ role: "user", content: message }],
                           max_tokens: 1500 }),
  });
  const reply = (await res.json()).choices?.[0]?.message?.content ?? "";
  // persist: the client can only poll, the 202 carried no body
  await admin.from("jobs").upsert({ id: jobId, status: "done", reply,
                                    user_id: (await admin.auth.getUser(jobId)).data.user?.id });
  await admin.from("chat_log").insert({ persona, user_msg: message, reply, kind: "advisor" });
};
```

```ts
// web/app/api/ask/route.ts  -- the route handler just enqueues
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { persona, message } = await req.json();
  const jobId = crypto.randomUUID();
  await fetch(`${process.env.URL}/.netlify/functions/ask-bg`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId, persona, message }),
  });
  return NextResponse.json({ jobId });          // returns instantly
}
```

```ts
// client: poll /api/jobs?id=<jobId>
for (let i = 0; i < 40; i++) {
  const r = await fetch(`/api/jobs?id=${jobId}`).then((r) => r.json());
  if (r.status === "done") return r.reply;
  await new Promise((r) => setTimeout(r, 1500));   // up to 60 s of polling
}
```

The `jobs` table (optional, not in the main migration):

```sql
create table if not exists public.jobs (
  id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending', reply text not null default '',
  created_at timestamptz not null default now());
alter table public.jobs enable row level security;
revoke all on table public.jobs from anon, authenticated;
grant select, insert, update on table public.jobs to authenticated;
create policy own_jobs on public.jobs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
```

Plan note: background functions are available on **credit-based plans, including Free**,
and on Enterprise — but **not on legacy Free/Starter plans**. Check which plan your account
is on (Usage & billing → Billing details) before you build on this.

---

## 4. Supabase: keys, auth, RLS, and running the SQL

### 4.1 Getting the URL and the keys

| Value | Where | Goes where |
|---|---|---|
| Project URL | Dashboard → **Connect** dialog | `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_URL` |
| Publishable key (`sb_publishable_…`) | Connect dialog / **Settings → API Keys** | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — browser |
| Secret key (`sb_secret_…`) | Settings → API Keys | `SUPABASE_SECRET_KEY` — functions only |
| Legacy `anon` key (JWT) | Settings → API Keys | same role as publishable |
| Legacy `service_role` key (JWT) | Settings → API Keys | same role as secret |

The `anon`/`service_role` JWT keys are **deprecated by the end of 2026** but still work
alongside the new keys — new projects show both. Rule of thumb from the docs: *anything you
ship* → publishable key + RLS; *anything you control* → secret key. The secret key
**bypasses every RLS policy** and is rejected in the browser (401 on User-Agent match).

### 4.2 The RLS pattern (why §5 looks the way it does)

```sql
alter table public.chat_log enable row level security;
revoke all on table public.chat_log from anon, authenticated;   -- grants are checked FIRST
grant select, insert, update, delete on table public.chat_log to authenticated;

create policy own_chat_log_select on public.chat_log for select to authenticated
  using ( (select auth.uid()) = user_id );
```

Four things worth internalising:

- **Grants are evaluated before policies.** The blanket default grants on a new `public`
  table give `anon` an insert path even with policies attached — hence the `revoke` first.
- **`auth.uid()` returns `null` when nobody is signed in**, and `null = user_id` is always
  false, so anon requests silently see nothing (or get `42501` if the grant is missing).
- **`(select auth.uid())`** (with the subselect) makes the planner evaluate it once per
  statement instead of once per row. Every policy in §5 uses it.
- **`profiles.id` *is* `auth.uid()`**, and `profiles.user_id` is a *stored generated*
  column mirroring `id`, so all 11 tables share one policy shape and the service_role sync
  path never forgets to set `user_id`.

### 4.3 Auth: email magic link (and do you even need it?)

**Yes, use it.** Five lines of client code, no password, works on the phone later:

```ts
const { error } = await supabase.auth.signInWithOtp({
  email: "billy@…",
  options: { emailRedirectTo: "https://YOUR-SITE.netlify.app/", shouldCreateUser: false },
});
```

Facts to plan around:

- Configure **Site URL** and **redirect URLs** (Authentication → URL Configuration) or the
  link is rejected. Set the Site URL to your Netlify domain, add the Netlify URL as an
  additional redirect URL.
- A magic link is valid **1 hour**, one-time use, and a user can request one **once per
  60 seconds**.
- The built-in email service **only sends to your organization's team-member addresses**
  and caps at **2 emails/hour project-wide** while "Confirm email" is on (`429
  over_email_send_rate_limit`). So sign in to Supabase with the exact address Billy will
  use, or attach custom SMTP. **This is the #1 thing that bites people here.**
- Magic Link and Email OTP share a template; adding `{{ .Token }}` to the Magic Link
  template turns it into a 6-digit code — nicer on a phone.

**Alternatives, honestly:** anonymous sign-ins give you a real `authenticated` user with an
`is_anonymous` claim and no email round-trip — the simplest possible MVP — but the UUID is
tied to that browser's storage, so clearing site data orphans the rows. A password is more
friction, not less. **Verdict: email magic link.** If the site URL were never public you
could skip auth and use the secret key server-side + Netlify password protection, but that
is strictly more work than a magic link for the same safety.

### 4.4 How to run the SQL

- **SQL Editor (recommended now):** Dashboard → SQL Editor → New query → paste §5 → Run.
  Runs as `postgres`, so the `auth.users` trigger and the `revoke`/`grant` statements work.
  The script is written to be **idempotent** — safe to paste a second time.
- **Migration CLI (recommended once the schema grows):**
  ```bash
  npm i -g supabase
  supabase login
  supabase link                       # in a folder containing supabase/
  supabase db push --remote           # applies supabase/migrations/*.sql in order
  ```
  The golden rule: **once you use migrations, never edit the remote schema by hand.** A
  change made in the remote SQL editor bypasses migration history and `db push` starts
  failing with sync errors (`supabase migration list --remote`, `supabase db pull --remote`,
  `supabase migration repair` are the recovery tools).
- **psql:** `psql "$SUPABASE_DB_URL" -f boss-agent/supabase/migrations/0001_boss_schema.sql`
  (connection string is in Settings → Database).

Checklist:

1. Create the project (region close to you; Free = 500 MB DB, 2 active projects).
2. Set Site URL + redirect URLs (Authentication → URL Configuration).
3. Create a publishable key and a secret key (Settings → API Keys).
4. Paste §5 into the SQL Editor and Run. Expect `Success. No rows returned`.
5. Sign in with the magic link, then run the sanity query in §5.8.
6. Put the three values into Netlify env vars (§6) and redeploy.

---

## 5. The schema — complete, copy-paste ready

This is the final content of
`C:\Users\BILLY\Downloads\dollars\boss-agent\supabase\migrations\0001_boss_schema.sql`
(the task text pointed at `dollars\supabase\migrations\…`; the file that actually exists in
this repo is under `boss-agent\`, and that is the one updated).

```sql
-- =============================================================================
-- BOSS-1 Supabase schema — FINAL (extends the original 0001_boss_schema.sql)
-- Mirrors the local SQLite truth in boss-agent/db.py, column for column, so the
-- sync script is a straight copy.  Safe to re-run in the SQL editor (idempotent).
--
-- Apply with one of:
--   (a) Supabase Dashboard -> SQL Editor -> New query -> paste -> Run   (easiest)
--   (b) supabase link && supabase db push --remote                       (migration CLI)
--   (c) psql "$SUPABASE_DB_URL" -f 0001_boss_schema.sql                  (direct)
--
-- Row Level Security is ON for every table and every policy is
--   auth.uid() = user_id
-- so the publishable (anon) key in the browser can only ever see YOUR rows.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 0. Helper: keep updated_at honest
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. Tables
--    Column names deliberately mirror boss-agent/db.py (d, track, count, ...).
--    Every table carries user_id so one policy shape covers all of them.
-- -----------------------------------------------------------------------------

-- One row per user.  profiles.id IS auth.users.id.
-- profiles.user_id is a STORED GENERATED column that mirrors id: it exists only
-- so the generic "auth.uid() = user_id" policy applies unchanged, and so the
-- service_role sync path never has to remember to set it by hand.
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  user_id       uuid not null unique generated always as (id) stored,
  name          text not null default '',
  place         text not null default '',
  hours         text not null default '',          -- free text: "3h after class"
  story         text not null default '',
  skills_now    text not null default '',
  skills_target text not null default '',
  rolemodels    text not null default '',
  fear          text not null default '',
  why_goal      text not null default '',
  one_problem   text not null default '',
  identity      text not null default '',          -- identity statement
  tone          text not null default 'gold',
  exam_dates    jsonb not null default '[]'::jsonb, -- free-form onboarding dates
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.daily_blocks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  d          date not null default current_date,
  planned    int  not null default 0,
  executed   int  not null default 0,
  hours      numeric not null default 0,
  note       text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, d)
);

create table if not exists public.reps (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  d       date not null default current_date,
  track   text not null,
  count   int  not null default 1
);

create table if not exists public.revenue (
  id      uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  d       date not null default current_date,
  amount  numeric not null default 0,
  note    text not null default ''
);

create table if not exists public.journal (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  d          date not null default current_date,
  text       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.memories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  kind       text not null default 'situation',
  text       text not null,
  active     boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_log (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references auth.users(id) on delete cascade,
  ts       timestamptz not null default now(),
  persona  text not null,
  user_msg text not null,
  reply    text not null,
  learned  int  not null default 0,
  kind     text not null default 'advisor'
);

create table if not exists public.plans (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  d          date not null default current_date,
  kind       text not null,                        -- morning | evening | week | ...
  text       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  d          date not null default current_date,
  subject    text not null,
  topic      text not null default '',
  minutes    int  not null default 0,
  quality    int  not null default 0,              -- 0-5
  created_at timestamptz not null default now()
);

create table if not exists public.exam_subjects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  subject    text not null,
  exam_date  date,
  weight     numeric not null default 1,           -- 0-1 exam weighting
  status     text not null default 'planned',      -- planned | studying | done
  updated_at timestamptz not null default now(),
  unique (user_id, subject)
);

create table if not exists public.pipeline_state (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  stage      text not null,                        -- morning | evening | week | sync | plan | review | reps
  ok         boolean not null default false,
  at         timestamptz,
  note       text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, stage)
);

-- -----------------------------------------------------------------------------
-- 2. Idempotent upgrades for anyone who already applied the first version of
--    this migration (create table if not exists does not add new columns).
-- -----------------------------------------------------------------------------
alter table public.profiles      add column if not exists skills_now    text not null default '';
alter table public.profiles      add column if not exists skills_target text not null default '';
alter table public.profiles      add column if not exists identity      text not null default '';
alter table public.profiles      add column if not exists tone          text not null default 'gold';
alter table public.profiles      add column if not exists exam_dates    jsonb not null default '[]'::jsonb;
alter table public.profiles      add column if not exists user_id       uuid;
alter table public.profiles      add column if not exists updated_at    timestamptz not null default now();

do $$
begin
  -- profiles.user_id only exists as a real column on pre-upgrade databases.
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles'
      and column_name = 'user_id' and is_generated = 'NEVER'
  ) then
    update public.profiles set user_id = id where user_id is null;
    -- drop the plain column; the generated one takes its place below
    execute 'alter table public.profiles drop column user_id';
    execute 'alter table public.profiles add column user_id uuid not null unique generated always as (id) stored';
  end if;
end $$;

-- The first version of this migration created a table called `daily`.
-- Move any rows into daily_blocks, then retire the old table.
do $$
begin
  if exists (select 1 from information_schema.tables
             where table_schema = 'public' and table_name = 'daily') then
    insert into public.daily_blocks (user_id, d, planned, executed, hours, note)
    select user_id, d, coalesce(planned, 0), coalesce(executed, 0),
           coalesce(hours, 0), coalesce(note, '')
    from public.daily
    on conflict (user_id, d) do nothing;
    drop table public.daily;
  end if;
end $$;

alter table public.daily_blocks add column if not exists updated_at timestamptz not null default now();
alter table public.memories       add column if not exists updated_at timestamptz not null default now();
alter table public.study_sessions add column if not exists created_at timestamptz not null default now();
alter table public.exam_subjects  add column if not exists updated_at timestamptz not null default now();
alter table public.pipeline_state add column if not exists updated_at timestamptz not null default now();
alter table public.journal        add column if not exists created_at timestamptz not null default now();

-- -----------------------------------------------------------------------------
-- 3. Indexes on the hot lookups (all policies filter on user_id first)
-- -----------------------------------------------------------------------------
create index if not exists daily_blocks_user_d_idx   on public.daily_blocks (user_id, d desc);
create index if not exists reps_user_d_idx           on public.reps (user_id, d desc);
create index if not exists revenue_user_d_idx        on public.revenue (user_id, d desc);
create index if not exists journal_user_d_idx        on public.journal (user_id, d desc);
create index if not exists memories_user_created_idx on public.memories (user_id, created_at desc);
create index if not exists chat_log_user_ts_idx      on public.chat_log (user_id, ts desc);
create index if not exists plans_user_kind_idx       on public.plans (user_id, kind, d desc);
create index if not exists study_user_d_idx          on public.study_sessions (user_id, d desc);
create index if not exists exam_subjects_user_idx    on public.exam_subjects (user_id, exam_date);

-- Full-text search over transcripts ("remember my previous conversations")
create index if not exists chat_log_fts_idx
  on public.chat_log
  using gin (to_tsvector('simple', coalesce(user_msg, '') || ' ' || coalesce(reply, '')));

-- -----------------------------------------------------------------------------
-- 4. updated_at triggers
-- -----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'daily_blocks', 'memories', 'exam_subjects',
    'study_sessions', 'pipeline_state'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format(
      'create trigger set_updated_at before update on public.%I '
      'for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 4b. Retire the policy names used by the first version of this migration
--     (it created one "for all" policy per table, named own_<table>).
--     `daily` is absent on purpose: its table was dropped above.
-- -----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['profiles','reps','revenue','memories','chat_log','plans']
  loop
    execute format('drop policy if exists own_%1$I on public.%1$I', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 5. RLS: enable, tighten grants, then four policies per table.
--    Following current Supabase guidance: revoke the blanket default grants,
--    then hand `authenticated` exactly select/insert/update/delete.  `anon`
--    gets nothing, so a signed-out visitor is denied before any policy runs.
-- -----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'daily_blocks', 'reps', 'revenue', 'journal', 'memories',
    'chat_log', 'plans', 'study_sessions', 'exam_subjects', 'pipeline_state'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);

    execute format('drop policy if exists own_%1$I_select on public.%1$I', t);
    execute format('drop policy if exists own_%1$I_insert on public.%1$I', t);
    execute format('drop policy if exists own_%1$I_update on public.%1$I', t);
    execute format('drop policy if exists own_%1$I_delete on public.%1$I', t);

    execute format(
      'create policy own_%1$I_select on public.%1$I for select to authenticated '
      'using ( (select auth.uid()) = user_id )', t);
    execute format(
      'create policy own_%1$I_insert on public.%1$I for insert to authenticated '
      'with check ( (select auth.uid()) = user_id )', t);
    execute format(
      'create policy own_%1$I_update on public.%1$I for update to authenticated '
      'using ( (select auth.uid()) = user_id ) with check ( (select auth.uid()) = user_id )', t);
    execute format(
      'create policy own_%1$I_delete on public.%1$I for delete to authenticated '
      'using ( (select auth.uid()) = user_id )', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 6. FTS helper for the agent's "remember that conversation" path.
--    Invoker rights by default, so RLS still applies to the caller.
-- -----------------------------------------------------------------------------
create or replace function public.search_transcripts(q text, max_rows int default 6)
returns table (id uuid, ts timestamptz, persona text, user_msg text, reply text)
language sql
stable
as $$
  select c.id, c.ts, c.persona, c.user_msg, c.reply
  from public.chat_log c
  where to_tsvector('simple', coalesce(c.user_msg, '') || ' ' || coalesce(c.reply, ''))
        @@ websearch_to_tsquery('simple', q)
  order by c.ts desc
  limit max_rows;
$$;

-- -----------------------------------------------------------------------------
-- 7. Optional: create the profile row the moment Billy signs in.
--    A trigger on auth.users needs superuser rights — this works in the SQL
--    editor, but NOT from a normal migration run by the CLI on some setups.
--    If it errors, drop it and insert the profile row from app code instead.
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Done.  Verify with:  select tablename from pg_tables where schemaname='public';
```

### 5.8 Sanity query after running it

```sql
select tablename from pg_tables where schemaname = 'public' order by tablename;
-- expect 11 rows: chat_log, daily_blocks, exam_subjects, journal, memories,
--                pipeline_state, plans, profiles, reps, revenue, study_sessions

-- while signed in as Billy (SQL editor runs as postgres, so set the claim manually):
set local role authenticated;
set local request.jwt.claim.sub = '<billy uuid>';
select count(*) from public.chat_log;   -- 0 rows, no error = RLS + grants correct
```

---

## 6. Secrets and cost

### 6.1 Where each key lives

| Variable | Netlify scope | Read from | Exposure |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Builds + Functions | browser + server | public (fine) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Builds + Functions | browser | public by design, RLS protects rows |
| `SUPABASE_URL` | Functions | server | private |
| `SUPABASE_SECRET_KEY` (or legacy `SUPABASE_SERVICE_ROLE_KEY`) | Functions | server | **bypasses RLS — never browser** |
| `GROQ_API_KEY` | Functions | server | private |
| `GEMINI_API_KEY` | Functions | server | private |
| `BOSS_PROVIDER`, `BOSS_MODEL` | Functions | server | private |

Client and admin Supabase clients (no new dependencies — `@supabase/supabase-js` ^2.47.0 is
already in `web/package.json`):

```ts
// web/lib/supabase-browser.ts
import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);

// web/lib/supabase-admin.ts   (route handlers only — never imported by a client component)
import { createClient } from "@supabase/supabase-js";
export const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
```

### 6.2 Groq free tier and pricing

Rate limits from <https://console.groq.com/docs/rate-limits> (the free-plan tab) — exact
per-model values are per-organization, so check
<https://console.groq.com/settings/limits>:

| Model | Free plan (RPM / RPD / TPM / TPD) | Developer plan | Price per 1M tok |
|---|---|---|---|
| `openai/gpt-oss-20b` | 30 / 1K / 8K / 200K | 1K RPM, 250K TPM | $0.075 in, $0.30 out (~1000 tok/s) |
| `openai/gpt-oss-120b` | 30 / 1K / 8K / 200K | 1K RPM, 250K TPM | $0.15 in, $0.60 out (~500 tok/s) |
| `llama-3.3-70b-versatile` | **not listed** | **"ContactSales" — Enterprise tier** | — |

**Important correction to `boss-agent/config.py`:** `llama-3.3-70b-versatile` is no longer
offered on the free/Developer plans — Groq's model list now marks it Enterprise
(ContactSales). Use `openai/gpt-oss-20b` (the default already in `config.py`, ~1000 tok/s,
131k context) or `openai/gpt-oss-120b` for harder reasoning. Your existing
`base_url = https://api.groq.com/openai/v1` and `GROQ_API_KEY` are unchanged.

### 6.3 Gemini free tier

From <https://ai.google.dev/gemini-api/docs/pricing>:

- **`gemini-3.8-flash` (and `gemini-flash-latest`, which points at it):** Free tier is
  **free of charge for input and output tokens**, including thinking tokens.
- Paid: $0.75 in / $3.75 out per 1M tokens through 2026-12-31, then $1.50 / $7.50.
- Free-tier usage means prompts are used to improve Google's products; paid does not.
- `gemini-2.5-flash` is deprecated and, from **2026-12-01**, routes to
  `gemini-3.5-flash-lite` automatically. Update `config.py`'s `default_model` to
  `gemini-3.8-flash` (or keep the `-latest` alias, which gets 2 weeks' notice before it
  changes underneath you).
- Per-project RPM/RPD for the free tier are **not published as a single number** in the
  docs — they are shown per project at <https://aistudio.google.com/rate-limit>.
  **Verify before relying on this.** (RPD quotas reset at midnight Pacific.)

### 6.4 Realistic monthly cost — one heavy user

Assumptions: 40 LLM calls/day, ~4k input tokens (persona + memories) + ~1.5k output tokens,
plus 2 pipeline runs/day.

| Line | Cost | Note |
|---|---|---|
| Netlify (Free) | **$0** | ~2.5k function invocations vs the 125k/site/month legacy Free limit; <1 GB bandwidth; 300 build minutes |
| Supabase (Free) | **$0** | 500 MB DB, 50k MAU, unlimited API requests. This data set is <5 MB |
| Gemini Flash free tier | **$0** | free tokens on Flash-class models |
| Groq, if you pay | **~$1** | 1,200 calls × (4k×$0.075 + 1.5k×$0.30)/1M ≈ **$0.84** |
| **Total** | **$0–3/month** | |

Two real risks, both non-monetary:

1. **Supabase free projects are paused after 1 week of inactivity.** A daily-use app
   survives; skip a holiday week and it pauses (restore from the dashboard). If that is
   unacceptable, Pro is **$25/mo** (8 GB disk, $10 compute credit covering one Micro
   instance, no pausing, 7-day backups).
2. **Groq's free tier is tighter than it looks:** 200K TPD total means 50 calls × 4k input
   tokens already brushes the daily cap. Keep Gemini as the default and Groq as the
   overflow — which is exactly what `BOSS_PROVIDER` already does.

---

## 7. Netlify vs the alternatives — one honest paragraph each

**Vercel.** The first-party home of Next.js, so framework support is the deepest and the
deploy is the least surprising; the decisive difference for *this* app is that Vercel's
function duration limits are tier-based and configurable well past 60 s on paid plans
(**verify current numbers at vercel.com/docs/limits**), which removes the entire §3 problem.
The cost of that is a Vercel-shaped workflow and, historically, a bill that grows with
bandwidth and function-seconds rather than staying at $0. If the 60-second cap becomes a
weekly annoyance, this is where you go — and the move is a Git re-connect, not a rewrite.

**Netlify (recommended).** Zero-config Next.js 15 via the maintained OpenNext adapter,
generous free tier that a single user will never leave, real env-var scoping so keys stay
server-side, Deploy Previews and instant rollbacks, and it pairs cleanly with an external
Postgres (Supabase) — which is the only long-lived state you need. Its weaknesses are the
60 s synchronous cap, 6 MB request payload, and the fact that background functions are
unavailable on legacy Free/Starter plans. For a React UI + Postgres + single user, none of
those bind you.

**Cloudflare Pages/Workers.** Cheapest and fastest at the edge, and there is a real
OpenNext adapter for it (`opennextjs-cloudflare`), but the Workers runtime is not Node —
no `child_process`, a different module model, and CPU-time-based limits rather than
wall-clock ones, which is exactly the wrong shape for "one request that thinks for 30–120
seconds". Combined with Workers' free-tier request accounting being generous but its
long-request behaviour being the tightest of the four, it is the most work for the least
benefit here. Worth revisiting only if you ever need global edge caching.

**Self-hosting.** A $5–6/month VPS (Hetzner/Railway/Fly) running `next build && next start`
or `output: 'standalone'` behind Caddy gets you the Python brain back, unlimited request
duration, and the Supabase CLI's full local stack in Docker — architecturally the strongest
option for a personal agent, because the "brain" and the "truth" live on one machine you
control. The price is that you own TLS, uptime, Postgres backups, security patches, and the
day the box dies. Honest verdict: the best *long-term* architecture, the worst *this
weekend* architecture.

**Recommendation: Netlify + Supabase now.** You get a shareable link in an afternoon, keys
never leave the server side, the phone story is just "open the link", and the escape hatch
(Vercel for longer timeouts, a VPS for the Python brain) requires no schema changes because
RLS + the Supabase URL live outside the host.

---

## 8. Concrete changes to this repo

1. `web/netlify.toml` **or** `netlify.toml` at the repo root with `base = "web"` (§2.3) —
   pick one location, not both.
2. `web/.nvmrc` containing `22`.
3. `web/lib/supabase-browser.ts` + `web/lib/supabase-admin.ts` (§6.1).
4. `web/lib/boss.ts`: delete the `child_process` bridge; replace `bossState`/`bossAsk` with
   Supabase reads + `fetch` to Groq/Gemini. Keep `boss-agent/` for local/dev only.
5. `web/app/api/ask/route.ts`, `pipeline/route.ts`: remove `export const maxDuration = 300`;
   route the slow work per §3.
6. `web/app/(app)/layout.tsx`: gate on `supabase.auth.getSession()` and show a
   "send me a magic link" screen when signed out.
7. `boss-agent/config.py`: change the Gemini default model to `gemini-3.8-flash`, and note
   that `llama-3.3-70b-versatile` is now Enterprise-only on Groq.
8. Netlify env vars (§6.1), then **Deploy site** → open the `.netlify.app` URL on the phone.

## 9. Sources

- Netlify: `docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview`,
  `/build/functions/configuration`, `/build/functions/background-functions`,
  `/build/configure-builds/file-based-configuration`, `/build/configure-builds/manage-dependencies`,
  `/build/frameworks/use-environment-variables-with-frameworks`,
  `/manage/accounts-and-billing/billing/billing-for-legacy-plans/legacy-pricing-plans`
- Supabase: `supabase.com/docs/guides/getting-started/api-keys`,
  `/guides/database/postgres/row-level-security`, `/guides/auth/auth-magic-link`,
  `/guides/auth/testing-auth-flows`, `/guides/deployment/database-migrations`,
  `supabase.com/pricing`
- Groq: `console.groq.com/docs/rate-limits`, `console.groq.com/docs/models`
- Google: `ai.google.dev/gemini-api/docs/pricing`, `/docs/rate-limits`, `/docs/models`

**Verify before relying on this:** Gemini's exact free-tier RPM/RPD per project
(aistudio.google.com/rate-limit); your account's exact Groq limits
(console.groq.com/settings/limits); whether your Netlify account is legacy or credit-based
(which decides background-function availability); Vercel's current duration limits.
