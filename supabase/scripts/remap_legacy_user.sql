-- ============================================================================
-- ONE-TIME OPS SCRIPT — remap legacy user data to the real auth user
-- ============================================================================
-- WHY: legacy rows were keyed to the BOSS_USER_ID env UUID. DOLAS uses real
-- Supabase auth, so the data must be moved to the auth account you sign in
-- with. This file is PL/pgSQL ONLY — the Supabase SQL editor does NOT support
-- psql \set / :'var' syntax (that is what caused `syntax error at or near`).
--
-- PREREQUISITES (in order):
--   1. supabase/migrations/0005_dolas_core.sql has been run (DOLAS tables).
--   2. supabase/migrations/0006_fix_updated_at.sql has been run — without it,
--      the study_sessions update aborts with
--      `record "new" has no field "updated_at"`.
--   3. The target account exists in Authentication -> Users.
--
-- HOW TO RUN: paste this WHOLE file into the SQL editor -> Run. The two UIDs
-- below are already filled in. Read the NOTICE lines in the Results tab.
--
-- SAFETY: UPDATE-ONLY — nothing is deleted. Every update is guarded so it only
-- touches rows owned by the legacy uid. Re-running is harmless (0 rows match).
-- ============================================================================

do $$
declare
  legacy_uid uuid := 'b5ca41a8-7d58-4d4b-b6bb-ba29656de98d';  -- old BOSS_USER_ID
  new_uid    uuid := '5c9f5c33-5d5b-4256-ae12-c8f98a6a0104';  -- your DOLAS login
  t          text;
  n          bigint;
  tables     text[] := array[
    'projects','memories','chat_log','daily_blocks','reps','revenue',
    'journal','plans','study_sessions','exam_subjects','distraction_log',
    'pipeline_state','schedule_blocks','goals','dev_tracks','skills',
    'milestones','tasks','availability','calendar_events','thoughts',
    'evidence','research_reports','reviews','behaviour_events',
    'assessments','opportunities','agent_meta','provider_usage'
  ];
begin
  -- ---------------------------------------------------------------- guards --
  if legacy_uid = new_uid then
    raise exception 'ABORT: legacy and target uid are identical';
  end if;
  if not exists (select 1 from auth.users where id = new_uid) then
    raise exception 'ABORT: target uid % is not an existing auth user — create the account first', new_uid;
  end if;

  -- --------------------------------------------------- pre-flight summary --
  raise notice 'REMAP  legacy %  ->  new %', legacy_uid, new_uid;
  perform 1 from public.profiles where id = legacy_uid;
  if found then
    raise notice 'pre-flight: legacy profile row exists';
  else
    raise notice 'pre-flight: WARNING no legacy profile row (fields will not be copied)';
  end if;

  -- ------------------------------------------- 1. ensure target profile row --
  insert into public.profiles (id, name) values (new_uid, '')
  on conflict (id) do nothing;

  -- ------------------------------------- 2. copy legacy profile fields over --
  -- profiles.user_id is GENERATED ALWAYS AS (id) — never update it directly.
  update public.profiles dst set
    name           = src.name,
    age            = src.age,
    place          = src.place,
    hours          = src.hours,
    story          = src.story,
    identity       = src.identity,
    skills_now     = src.skills_now,
    skills_target  = src.skills_target,
    rolemodels     = src.rolemodels,
    fear           = src.fear,
    why_goal       = src.why_goal,
    goal_12m       = src.goal_12m,
    one_problem    = src.one_problem,
    exam_note      = src.exam_note,
    master_profile = src.master_profile,
    tone           = src.tone,
    onboarded      = src.onboarded,
    exam_dates     = src.exam_dates,
    avatar_url     = src.avatar_url,
    phase          = src.phase
  from public.profiles src
  where src.id = legacy_uid
    and dst.id = new_uid
    and (src.name <> '' or src.story <> '' or coalesce(src.master_profile,'') <> '');
  get diagnostics n = row_count;
  raise notice 'profile fields copied: % row(s)', n;

  -- --------------------------------------- 3. move every table's ownership --
  foreach t in array tables loop
    if to_regclass(format('public.%I', t)) is null then
      raise notice '%: MISSING TABLE — skipped (run migration 0005)', t;
      continue;
    end if;
    execute format(
      'update public.%I set user_id = $1 where user_id = $2', t)
      using new_uid, legacy_uid;
    get diagnostics n = row_count;
    if n > 0 then
      raise notice '%: % row(s) moved', t, n;
    end if;
  end loop;

  -- ------------------------------------------- 4. verify (read the output) --
  raise notice '--- VERIFY: rows now under the NEW uid ---';
  foreach t in array tables loop
    if to_regclass(format('public.%I', t)) is not null then
      execute format('select count(*) from public.%I where user_id = $1', t) into n using new_uid;
      if n > 0 then raise notice '%: %', t, n; end if;
    end if;
  end loop;
  select count(*) into n from public.profiles where id = new_uid;
  raise notice 'profile_row: %', n;

  raise notice '--- VERIFY: rows still under the LEGACY uid (must all be 0) ---';
  foreach t in array tables loop
    if to_regclass(format('public.%I', t)) is not null then
      execute format('select count(*) from public.%I where user_id = $1', t) into n using legacy_uid;
      if n > 0 then raise notice 'LEFTOVER %: %', t, n; end if;
    end if;
  end loop;

  raise notice 'DONE. Nothing was deleted. The legacy profile row stays as a backup.';
  -- Optional cleanup once you have confirmed everything looks right in the app
  -- (uncomment to remove the retired legacy profile row):
  -- delete from public.profiles where id = legacy_uid;
end $$;
