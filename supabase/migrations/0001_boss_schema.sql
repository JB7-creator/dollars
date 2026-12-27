-- ============================================================================
-- BOSS — Personal Board of Directors.  SUPABASE SCHEMA + ROW LEVEL SECURITY
-- ============================================================================
-- Project:  https://cxhprqxeagyohooiilfc.supabase.co
--
-- HOW TO RUN (takes about 2 minutes):
--   1. Open https://supabase.com/dashboard/project/cxhprqxeagyohooiilfc
--   2. Left sidebar -> SQL Editor -> New query
--   3. Paste this WHOLE file -> Run
--   4. Verify the last query returns one `true` row per table.
--   5. Authentication -> Providers -> Email: enable "Allow new signups", set the
--      Site URL to your Netlify URL and add http://localhost:3000 as a redirect.
--   6. Project Settings -> API -> copy the `anon` (publishable) key AND the
--      `service_role` (secret) key. Anon goes in NEXT_PUBLIC_*, service_role
--      goes in SUPABASE_SERVICE_ROLE_KEY (server only, never in the browser).
--
-- Safe to run more than once: every statement is idempotent.
-- RLS is ON for every table: a signed-in user can only ever see THEIR OWN rows.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------- updated_at helper
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- 1. TABLES.  Column names mirror boss-agent/db.py so the SQLite truth and the
--    Postgres truth stay readable side by side.  Every table carries user_id so
--    ONE policy shape covers all of them.
-- ---------------------------------------------------------------------------

-- One row per user. profiles.id IS auth.users.id.
-- profiles.user_id is a STORED GENERATED column that mirrors id: it exists so
-- the generic "auth.uid() = user_id" policy applies unchanged, and so the
-- service_role sync path never has to remember to set it by hand.
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  user_id       uuid not null unique generated always as (id) stored,
  name          text not null default '',
  age           text not null default '',
  place         text not null default '',
  hours         text not null default '',        -- free text: "35h/week"
  story         text not null default '',
  identity      text not null default '',        -- the "I am someone who ___" line
  skills_now    text not null default '',
  skills_target text not null default '',
  rolemodels    text not null default '',
  fear          text not null default '',
  why_goal      text not null default '',
  goal_12m      text not null default '',
  one_problem   text not null default '',
  exam_note     text not null default '',
  master_profile text not null default '',      -- the full foundational profile, verbatim
  tone          text not null default 'brutal',  -- brutal | warm | analytical
  onboarded     boolean not null default false,  -- the gate: no profile, no board
  exam_dates    jsonb not null default '[]'::jsonb,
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
  kind       text not null default '',          -- morning | evening | week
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
  quality    int  not null default 0,           -- retrieval questions answered right
  type       text not null default 'study',    -- study | retrieval | past_paper
  created_at timestamptz not null default now(),
  -- required by the set_updated_at trigger attached in §4 (0006 fixes live DBs
  -- where this column was missing).
  updated_at timestamptz not null default now()
);

create table if not exists public.exam_subjects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  subject    text not null,
  exam_date  date,
  weight     numeric not null default 1,        -- exam weighting / importance
  confidence int not null default 1,            -- 1..5 self-rated
  status     text not null default 'planned',   -- planned | studying | done | dropped
  updated_at timestamptz not null default now(),
  unique (user_id, subject)
);

create table if not exists public.distraction_log (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references auth.users(id) on delete cascade,
  ts       timestamptz not null default now(),
  source   text not null,                       -- phone | doomscroll | classmates | doubt
  minutes  int  not null default 0,
  context  text not null default ''
);

create table if not exists public.pipeline_state (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  stage      text not null,                     -- morning | evening | week | sync | plan | review
  ok         boolean not null default false,
  at         timestamptz,
  note       text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, stage)
);

-- Projects are evidence, not intentions. Status separates what he is actually
-- shipping from what he is merely thinking about.
create table if not exists public.projects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  url        text not null default '',
  status     text not null default 'explored', -- active | paused | killed | explored | done
  audience   text not null default '',
  summary    text not null default '',
  users      int not null default 0,
  evidence   text not null default '',
  next_step  text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------------------------------------------------------------------------
-- 2. IDEMPOTENT UPGRADES (create table if not exists never adds new columns,
--    so re-running this on an older copy of the schema brings it current).
-- ---------------------------------------------------------------------------
-- profiles.user_id: three cases to handle.
--   1. already a GENERATED column (fresh run of this file)      -> do nothing
--   2. a PLAIN column (old profile row written by app code)    -> mirror id, replace
--   3. MISSING entirely (pre-user_id schema)                    -> add it generated
do $$
declare col text;
begin
  select is_generated into col
  from information_schema.columns
  where table_schema = 'public' and table_name = 'profiles' and column_name = 'user_id';

  if col is null then
    execute 'alter table public.profiles add column user_id uuid not null unique '
            'generated always as (id) stored';
  elsif col = 'NEVER' then
    update public.profiles set user_id = id where user_id is null;
    execute 'alter table public.profiles drop column user_id';
    execute 'alter table public.profiles add column user_id uuid not null unique '
            'generated always as (id) stored';
  end if;
end $$;

-- v1 of this migration called it `daily`. Move the rows, retire the old table.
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

alter table public.daily_blocks  add column if not exists updated_at timestamptz not null default now();
alter table public.memories       add column if not exists updated_at timestamptz not null default now();
alter table public.study_sessions add column if not exists created_at timestamptz not null default now();
alter table public.study_sessions add column if not exists type text not null default 'study';
alter table public.exam_subjects  add column if not exists updated_at timestamptz not null default now();
alter table public.exam_subjects  add column if not exists confidence int not null default 1;
alter table public.pipeline_state  add column if not exists updated_at timestamptz not null default now();
alter table public.journal        add column if not exists created_at timestamptz not null default now();
alter table public.profiles       add column if not exists onboarded boolean not null default false;
alter table public.profiles       add column if not exists master_profile text not null default '';
alter table public.projects       add column if not exists users int not null default 0;
alter table public.projects       add column if not exists evidence text not null default '';
alter table public.projects       add column if not exists next_step text not null default '';
create index if not exists projects_user_idx on public.projects (user_id, status);

-- ---------------------------------------------------------------------------
-- 3. INDEXES on the hot lookups (every policy filters on user_id first)
-- ---------------------------------------------------------------------------
create index if not exists daily_blocks_user_d_idx   on public.daily_blocks (user_id, d desc);
create index if not exists reps_user_d_idx           on public.reps (user_id, d desc);
create index if not exists revenue_user_d_idx        on public.revenue (user_id, d desc);
create index if not exists journal_user_d_idx        on public.journal (user_id, d desc, id desc);
create index if not exists memories_user_created_idx on public.memories (user_id, created_at desc);
create index if not exists chat_log_user_ts_idx      on public.chat_log (user_id, ts desc);
create index if not exists chat_log_persona_idx      on public.chat_log (user_id, persona, ts desc);
create index if not exists plans_user_kind_idx       on public.plans (user_id, kind, d desc);
create index if not exists study_user_d_idx          on public.study_sessions (user_id, d desc);
create index if not exists exam_subjects_user_idx    on public.exam_subjects (user_id, exam_date);
create index if not exists distract_user_ts_idx      on public.distraction_log (user_id, ts desc);

-- Full-text search over transcripts ("remember my previous conversations")
create index if not exists chat_log_fts_idx
  on public.chat_log
  using gin (to_tsvector('simple', coalesce(user_msg, '') || ' ' || coalesce(reply, '')));

-- ---------------------------------------------------------------------------
-- 4. updated_at triggers
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY.
--    Revoke the blanket default grants, then hand `authenticated` exactly
--    select/insert/update/delete. `anon` gets nothing, so a signed-out visitor
--    is denied before any policy runs. Four policies per table.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'daily_blocks', 'reps', 'revenue', 'journal', 'memories',
    'chat_log', 'plans', 'study_sessions', 'exam_subjects',
    'distraction_log', 'pipeline_state', 'projects'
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

-- ---------------------------------------------------------------------------
-- 6. FTS helper for the agent's "remember that conversation" path.
--    Invoker rights by default, so RLS still applies to the caller.
-- ---------------------------------------------------------------------------
create or replace function public.search_transcripts(q text, max_rows int default 6)
returns table (id uuid, ts timestamptz, persona text, user_msg text, reply text)
language sql stable as $$
  select c.id, c.ts, c.persona, c.user_msg, c.reply
  from public.chat_log c
  where to_tsvector('simple', coalesce(c.user_msg, '') || ' ' || coalesce(c.reply, ''))
        @@ websearch_to_tsquery('simple', q)
  order by c.ts desc
  limit max_rows;
$$;

-- ---------------------------------------------------------------------------
-- 7. Create the profile row the moment Billy signs in.
--    A trigger on auth.users needs elevated rights: this works in the SQL
--    editor. If it errors on your project, drop it and insert the profile row
--    from app code instead (the app already upserts on first save).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 8. VERIFY — after running, this must show one `true` row per table.
-- ---------------------------------------------------------------------------
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname;
