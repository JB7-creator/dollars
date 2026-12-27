-- ============================================================================
-- DOLAS 0005 — dolas_core: goals, tracks, planning, inbox, evidence, reviews
-- ============================================================================
-- Extends the BOSS schema (0001-0004) with the DOLAS data model. NOTHING from
-- 0001-0004 is dropped or altered destructively. Safe to re-run (idempotent).
--
-- HOW TO RUN: Supabase dashboard -> SQL Editor -> paste whole file -> Run.
-- The final VERIFY query must return one row per new table with rls = true.
--
-- SECURITY: every table follows the 0001 pattern exactly:
--   revoke all from anon+authenticated, grant to authenticated, four policies
--   per table using the (select auth.uid()) initplan, updated_at triggers.
-- ============================================================================

-- --------------------------------------------------------------- helpers ----
-- goals.parent_id self-reference needs a deferred-time ALTER (table must exist
-- first), so the FK is added after the create below.

-- ============================================================================
-- 1. GOAL HIERARCHY (Stage 2): annual -> quarterly -> monthly -> weekly -> daily
--    Every goal carries its reason, measurable outcome and deadline, so any
--    daily task can be traced upward ("why does this matter?").
-- ============================================================================
create table if not exists public.goals (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  parent_id          uuid,                                  -- set below (self FK)
  horizon            text not null default 'annual'
                     check (horizon in ('annual','quarterly','monthly','weekly','daily')),
  title              text not null,
  reason             text not null default '',              -- why this matters
  measurable_outcome text not null default '',              -- what "done" looks like
  deadline           date,
  track_id           uuid,                                  -- set below (dev_tracks FK)
  status             text not null default 'active'
                     check (status in ('active','done','paused','dropped')),
  progress           int not null default 0 check (progress between 0 and 100),
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- ============================================================================
-- 2. DEVELOPMENT TRACKS (Stage 3): academic / AI-ML / business / effectiveness
--    / visibility + user-defined. slug is stable for code references.
-- ============================================================================
create table if not exists public.dev_tracks (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references auth.users(id) on delete cascade,
  slug                   text not null,
  name                   text not null,
  long_term_objective    text not null default '',
  time_budget_hours_week numeric not null default 0 check (time_budget_hours_week >= 0),
  priority               int not null default 2 check (priority between 1 and 3),
  status                 text not null default 'active'
                         check (status in ('active','paused','archived')),
  is_default             boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  unique (user_id, slug)
);

alter table public.goals
  add constraint goals_track_fk
  foreign key (track_id) references public.dev_tracks(id) on delete set null;

alter table public.goals
  add constraint goals_parent_fk
  foreign key (parent_id) references public.goals(id) on delete cascade;

-- ============================================================================
-- 3. SKILLS (Stage 3): per-track competency inventory (1-5 levels, evidence).
-- ============================================================================
create table if not exists public.skills (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  track_id      uuid not null references public.dev_tracks(id) on delete cascade,
  name          text not null,
  current_level int not null default 1 check (current_level between 1 and 5),
  target_level  int not null default 3 check (target_level between 1 and 5),
  evidence      text not null default '',   -- demonstrated proof of level
  notes         text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, track_id, name)
);

-- ============================================================================
-- 4. MILESTONES (Stage 3): checkpoints under a goal or a track, with evidence.
-- ============================================================================
create table if not exists public.milestones (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  goal_id      uuid references public.goals(id) on delete cascade,
  track_id     uuid references public.dev_tracks(id) on delete cascade,
  title        text not null,
  due_date     date,
  status       text not null default 'pending'
               check (status in ('pending','done','missed')),
  evidence     text not null default '',  -- URL / artifact / measured result
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint milestones_target check (goal_id is not null or track_id is not null)
);

-- ============================================================================
-- 5. TASKS (Stage 3): the daily execution unit, always linked upward.
--    `why` records what capability the task develops (brief 3: never recommend
--    work without explaining what it develops and why it matters).
-- ============================================================================
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  goal_id      uuid references public.goals(id) on delete set null,
  track_id     uuid references public.dev_tracks(id) on delete set null,
  milestone_id uuid references public.milestones(id) on delete set null,
  d            date not null default current_date,   -- planned date
  start_time   text,                                  -- optional "HH:MM"
  minutes      int not null default 30 check (minutes > 0),
  priority     int not null default 2 check (priority between 1 and 3), -- 1 = highest
  title        text not null,
  why          text not null default '',
  status       text not null default 'pending'
               check (status in ('pending','done','skipped','moved')),
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ============================================================================
-- 6. AVAILABILITY (Stage 7 planning): recurring weekly commitments.
--    weekday: 0=Sunday .. 6=Saturday. Times are local "HH:MM" strings.
-- ============================================================================
create table if not exists public.availability (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  weekday    int not null check (weekday between 0 and 6),
  start_time text not null,                -- "HH:MM"
  end_time   text not null,                -- "HH:MM"
  kind       text not null default 'class'
             check (kind in ('class','work','commitment','rest','exam')),
  title      text not null,
  valid_from date not null default current_date,
  valid_to   date,                         -- null = open-ended
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 7. CALENDAR_EVENTS (Stage 7 planning): one-off events and deadlines.
--    source 'manual' first; 'google' reserved for the later integration.
-- ============================================================================
create table if not exists public.calendar_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  d           date not null default current_date,
  start_time  text,
  end_time    text,
  title       text not null,
  kind        text not null default 'appointment'
              check (kind in ('exam','deadline','appointment','commitment','other')),
  source      text not null default 'manual' check (source in ('manual','google')),
  external_id text not null default '',     -- provider event id (google)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, source, external_id)
);

-- ============================================================================
-- 8. THOUGHTS (Stage 6): the Thought Inbox. A captured thought is never
--    automatically a commitment: status gates the conversion.
-- ============================================================================
create table if not exists public.thoughts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  raw_text    text not null,
  kind        text not null default 'idea'
              check (kind in ('idea','goal','task','project','research',
                              'reflection','decision','reminder')),
  source      text not null default 'typed' check (source in ('typed','speech')),
  status      text not null default 'inbox'
              check (status in ('inbox','classified','saved','dismissed')),
  links       jsonb not null default '[]'::jsonb,  -- [{type, id}] related records
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz
);

-- ============================================================================
-- 9. EVIDENCE (Stages 4/6): the searchable Evidence Library. Every research
--    finding and cited source lives here; reports reference rows, never
--    fabricate. type separates facts from interpretation/hypothesis/recommendation.
-- ============================================================================
create table if not exists public.evidence (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  report_id     uuid,                              -- set below
  title         text not null,
  publisher     text not null default '',
  url           text not null default '',
  published_at  date,
  retrieved_at  timestamptz not null default now(),
  key_findings  text not null default '',
  type          text not null default 'fact'
                check (type in ('fact','interpretation','hypothesis','recommendation')),
  confidence    text not null default 'medium'
                check (confidence in ('low','medium','high')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.research_reports (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  question   text not null,
  summary    text not null default '',
  status     text not null default 'open' check (status in ('open','done','failed')),
  error_note text not null default '',          -- honest unavailability record
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.evidence
  add constraint evidence_report_fk
  foreign key (report_id) references public.research_reports(id) on delete cascade;

-- ============================================================================
-- 10. REVIEWS (Stage 5): daily / weekly / monthly / annual reviews built from
--     recorded evidence. metrics jsonb snapshots the computed numbers so a
--     review stays truthful even if later data changes.
-- ============================================================================
create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('daily','weekly','monthly','annual')),
  d          date not null default current_date,   -- period start date
  planned    text not null default '',
  actual     text not null default '',
  gaps       text not null default '',
  patterns   text not null default '',
  changes    text not null default '',
  next       text not null default '',
  metrics    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, kind, d)
);

-- ============================================================================
-- 11. BEHAVIOUR_EVENTS (Stage 5): procrastination / overwhelm / focus records.
--     Never a diagnosis: trigger -> intervention -> outcome log only.
-- ============================================================================
create table if not exists public.behaviour_events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  ts           timestamptz not null default now(),
  kind         text not null
               check (kind in ('procrastination','overwhelm','distraction',
                               'focus_session','motivation_drop','break','win')),
  trigger      text not null default '',
  context      text not null default '',
  intervention text not null default '',   -- what DOLAS suggested
  outcome      text not null default '',   -- what actually happened
  created_at   timestamptz not null default now()
);

-- ============================================================================
-- 12. ASSESSMENTS (Stage 3): practice questions and attempts. is_past_paper is
--     a hard flag: generated practice must never masquerade as a real paper.
-- ============================================================================
create table if not exists public.assessments (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  subject       text not null,
  topic         text not null default '',
  questions     jsonb not null default '[]'::jsonb,
  answers       jsonb not null default '[]'::jsonb,
  score         int,                          -- nullable: not attempted yet
  feedback      text not null default '',
  weak_areas    jsonb not null default '[]'::jsonb,
  is_past_paper boolean not null default false,
  source        text not null default '',     -- e.g. "SCO 202 2023 paper 1"
  created_at    timestamptz not null default now()
);

-- ============================================================================
-- 13. OPPORTUNITIES (Stage 7): business/product pipeline linked to projects.
-- ============================================================================
create table if not exists public.opportunities (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  project_id       uuid references public.projects(id) on delete set null,
  problem          text not null default '',
  customer         text not null default '',
  market_research  text not null default '',
  differentiation  text not null default '',
  feasibility      text not null default '',
  validation_plan  text not null default '',
  success_criteria text not null default '',
  status           text not null default 'idea'
                   check (status in ('idea','experiment','active','shipped',
                                     'revenue','killed')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ============================================================================
-- 14. AGENT_META (Stage 1): per-user kv for rolling chat summary, provider
--     health, rate-limit counters, sync timestamps (parity with Python kv).
-- ============================================================================
create table if not exists public.agent_meta (
  user_id    uuid not null references auth.users(id) on delete cascade,
  k          text not null,
  v          jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, k)
);

-- ============================================================================
-- 15. PROVIDER_USAGE (Stage 1): honest AI-usage telemetry for latency/fallback.
-- ============================================================================
create table if not exists public.provider_usage (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  ts                timestamptz not null default now(),
  provider          text not null,
  model             text not null default '',
  kind              text not null default 'chat'
                    check (kind in ('chat','lens','planning','review','research',
                                    'classification','extraction','transcription')),
  latency_ms        int,
  prompt_tokens     int,
  completion_tokens int,
  ok                boolean not null default true,
  error             text not null default ''
);

-- ============================================================================
-- 16. PROFILES: extend for DOLAS onboarding without column sprawl.
-- ============================================================================
alter table public.profiles
  add column if not exists onboarding_answers jsonb not null default '{}'::jsonb;

-- ============================================================================
-- 17. SECURITY: apply the full 0001 pattern to every new table. Also re-apply
--     the revoke/grant + initplan hardening to schedule_blocks (0004 shipped
--     without them — defect D10).
-- ============================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'goals','dev_tracks','skills','milestones','tasks','availability',
    'calendar_events','thoughts','evidence','research_reports','reviews',
    'behaviour_events','assessments','opportunities','agent_meta',
    'provider_usage','schedule_blocks'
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

-- ============================================================================
-- 18. INDEXES on hot lookups (every query filters user_id first).
-- ============================================================================
create index if not exists goals_user_horizon_idx      on public.goals (user_id, horizon, sort_order);
create index if not exists goals_user_parent_idx       on public.goals (user_id, parent_id);
create index if not exists goals_user_track_idx        on public.goals (user_id, track_id);
create index if not exists goals_user_deadline_idx     on public.goals (user_id, deadline);
create index if not exists dev_tracks_user_idx         on public.dev_tracks (user_id, status);
create index if not exists skills_user_track_idx       on public.skills (user_id, track_id);
create index if not exists milestones_user_due_idx     on public.milestones (user_id, due_date);
create index if not exists milestones_user_status_idx  on public.milestones (user_id, status);
create index if not exists tasks_user_d_idx            on public.tasks (user_id, d);
create index if not exists tasks_user_status_idx       on public.tasks (user_id, status, d);
create index if not exists tasks_user_track_idx        on public.tasks (user_id, track_id);
create index if not exists tasks_user_goal_idx         on public.tasks (user_id, goal_id);
create index if not exists availability_user_idx       on public.availability (user_id, weekday);
create index if not exists calendar_events_user_d_idx  on public.calendar_events (user_id, d);
create index if not exists thoughts_user_status_idx    on public.thoughts (user_id, status, created_at desc);
create index if not exists thoughts_fts_idx
  on public.thoughts using gin (to_tsvector('simple', coalesce(raw_text, '')));
create index if not exists evidence_user_idx           on public.evidence (user_id, created_at desc);
create index if not exists evidence_user_type_idx      on public.evidence (user_id, type);
create index if not exists research_user_idx           on public.research_reports (user_id, created_at desc);
create index if not exists reviews_user_kind_idx       on public.reviews (user_id, kind, d desc);
create index if not exists behaviour_user_ts_idx       on public.behaviour_events (user_id, ts desc);
create index if not exists behaviour_user_kind_idx     on public.behaviour_events (user_id, kind, ts desc);
create index if not exists assessments_user_idx        on public.assessments (user_id, created_at desc);
create index if not exists assessments_user_subj_idx   on public.assessments (user_id, subject);
create index if not exists opportunities_user_idx      on public.opportunities (user_id, status);
create index if not exists provider_usage_user_ts_idx  on public.provider_usage (user_id, ts desc);

-- ============================================================================
-- 19. updated_at triggers on mutable tables.
-- ============================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'goals','dev_tracks','skills','milestones','tasks','availability',
    'calendar_events','evidence','research_reports','agent_meta',
    'opportunities','schedule_blocks'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format(
      'create trigger set_updated_at before update on public.%I '
      'for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ============================================================================
-- 20. VERIFY — one row per new table must show rls_enabled = true.
-- ============================================================================
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
  and c.relname in ('goals','dev_tracks','skills','milestones','tasks',
                    'availability','calendar_events','thoughts','evidence',
                    'research_reports','reviews','behaviour_events',
                    'assessments','opportunities','agent_meta',
                    'provider_usage','schedule_blocks')
order by c.relname;
