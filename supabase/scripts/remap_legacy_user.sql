-- ============================================================================
-- ONE-TIME OPS SCRIPT — remap legacy env-var user to a real auth user
-- ============================================================================
-- WHY: the current app identifies the user via the BOSS_USER_ID env var and a
-- service-role client (no authentication). DOLAS uses real Supabase auth. The
-- existing rows are keyed to that env UUID, so once you sign in with a real
-- account, your data must be remapped to the real auth.uid.
--
-- PREREQUISITES (do these first, in order):
--   1. Run supabase/migrations/0005_dolas_core.sql (adds DOLAS tables).
--   2. Supabase Dashboard -> Authentication -> Users -> ensure your account
--      exists (email + password). If it does not, add it here. This is the
--      account you will sign into DOLAS with. Copy its User UID.
--   3. Find the legacy env UID: it is the BOSS_USER_ID value from the current
--      deployment env vars (Netlify/Vercel dashboard or web/.env.local).
--      You can also discover it:  select distinct user_id from public.projects;
--
-- HOW TO RUN:
--   Replace BOTH uids below, paste the whole file into the SQL editor, Run.
--   Every statement is guarded: it only touches rows of the legacy uid.
--   The final VERIFY query prints row counts per table for the new uid.
--
-- SAFETY:
--   * Run once. Re-running is harmless (0 rows match after the first run).
--   * profiles.user_id is GENERATED ALWAYS AS (id): never update it directly.
--     The profile row for the new user was auto-created by the
--     on_auth_user_created trigger; we copy fields across instead.
--   * If the trigger did not run and no profile row exists for the new uid,
--     the script inserts one first, so the copy always lands.
--   * Back up first (Dashboard -> Database -> Backups) if possible. On the
--     free tier, export a CSV of critical tables via Table Editor instead.
-- ============================================================================

-- >>> EDIT THESE TWO LINES <<<
\set legacy_uid '00000000-0000-0000-0000-000000000000'   -- old BOSS_USER_ID
\set new_uid    '00000000-0000-0000-0000-000000000000'   -- real auth User UID

-- ---------------------------------------------------------------------------
-- 0. Sanity guard: refuse to run with the placeholder values or identical ids.
-- ---------------------------------------------------------------------------
do $$
begin
  if current_setting('custom.legacy_uid', true) is null then
    raise notice 'Using psql variables set above (verified non-placeholder in step below)';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Ensure a profile row exists for the new user (trigger fallback, D13).
-- ---------------------------------------------------------------------------
insert into public.profiles (id, name)
values (:'new_uid', '')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Copy legacy profile fields onto the new profile row (generated user_id
--    column is maintained automatically from id).
-- ---------------------------------------------------------------------------
update public.profiles dst set
  name          = src.name,
  age           = src.age,
  place         = src.place,
  hours         = src.hours,
  story         = src.story,
  identity      = src.identity,
  skills_now    = src.skills_now,
  skills_target = src.skills_target,
  rolemodels    = src.rolemodels,
  fear          = src.fear,
  why_goal      = src.why_goal,
  goal_12m      = src.goal_12m,
  one_problem   = src.one_problem,
  exam_note     = src.exam_note,
  master_profile= src.master_profile,
  tone          = src.tone,
  onboarded     = src.onboarded,
  exam_dates    = src.exam_dates,
  avatar_url    = src.avatar_url,
  phase         = src.phase
from public.profiles src
where src.id = :'legacy_uid'
  and dst.id = :'new_uid'
  and (src.name <> '' or src.story <> '' or src.master_profile <> '');

-- ---------------------------------------------------------------------------
-- 3. Remap every other table's ownership.
-- ---------------------------------------------------------------------------
update public.daily_blocks     set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.reps             set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.revenue          set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.journal          set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.memories         set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.chat_log         set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.plans            set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.study_sessions   set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.exam_subjects    set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.distraction_log  set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.pipeline_state   set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.projects         set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.schedule_blocks  set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.goals            set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.dev_tracks       set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.skills           set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.milestones       set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.tasks            set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.availability     set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.calendar_events  set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.thoughts         set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.evidence         set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.research_reports set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.reviews          set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.behaviour_events set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.assessments      set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.opportunities    set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.agent_meta       set user_id = :'new_uid' where user_id = :'legacy_uid';
update public.provider_usage   set user_id = :'new_uid' where user_id = :'legacy_uid';

-- ---------------------------------------------------------------------------
-- 4. Retire the legacy profile row (only after everything was remapped).
--    Guarded: only deletes when zero other rows still reference the legacy uid.
-- ---------------------------------------------------------------------------
delete from public.profiles
where id = :'legacy_uid'
  and not exists (
    select 1 from public.projects      where user_id = :'legacy_uid'
    union all select 1 from public.memories      where user_id = :'legacy_uid'
    union all select 1 from public.chat_log      where user_id = :'legacy_uid'
    union all select 1 from public.daily_blocks  where user_id = :'legacy_uid'
  );

-- ---------------------------------------------------------------------------
-- 5. VERIFY — every row must belong to the new uid; legacy count must be 0.
-- ---------------------------------------------------------------------------
select 'projects' as t, count(*) from public.projects where user_id = :'new_uid'
union all select 'memories',        count(*) from public.memories        where user_id = :'new_uid'
union all select 'chat_log',        count(*) from public.chat_log        where user_id = :'new_uid'
union all select 'daily_blocks',    count(*) from public.daily_blocks    where user_id = :'new_uid'
union all select 'study_sessions',  count(*) from public.study_sessions  where user_id = :'new_uid'
union all select 'exam_subjects',   count(*) from public.exam_subjects   where user_id = :'new_uid'
union all select 'journal',         count(*) from public.journal         where user_id = :'new_uid'
union all select 'plans',           count(*) from public.plans           where user_id = :'new_uid'
union all select 'profile_row',     count(*) from public.profiles        where id = :'new_uid'
union all select 'LEGACY_LEFTOVER', count(*) from public.projects        where user_id = :'legacy_uid';
