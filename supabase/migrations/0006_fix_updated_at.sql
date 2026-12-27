-- ============================================================================
-- 0006 — FIX: "record new has no field updated_at" on study_sessions
-- ============================================================================
-- SYMPTOM: every UPDATE on study_sessions (and any other table that has the
-- set_updated_at trigger but no updated_at column) fails with:
--   `record "new" has no field "updated_at"`
-- CAUSE: migration 0001 §4 attached public.set_updated_at() to study_sessions,
-- but that table never had an updated_at column.
-- FIX: wherever the trigger is attached and the column is missing, add the
-- column. Idempotent — safe to run more than once.
--
-- HOW TO RUN: Supabase dashboard -> SQL Editor -> paste this WHOLE file -> Run.
-- VERIFY: the query at the bottom must return ZERO rows.
-- ============================================================================

do $$
declare
  r record;
begin
  for r in
    select distinct c.relname as table_name
    from pg_trigger tg
    join pg_class c     on c.oid = tg.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p      on p.oid = tg.tgfoid
    where n.nspname = 'public'
      and p.proname  = 'set_updated_at'
      and not exists (
        select 1 from pg_attribute a
        where a.attrelid = c.oid
          and a.attname  = 'updated_at'
          and not a.attisdropped
      )
  loop
    execute format(
      'alter table public.%I add column if not exists updated_at timestamptz not null default now()',
      r.table_name);
    raise notice 'added missing updated_at column to public.%', r.table_name;
  end loop;
end $$;

-- VERIFY: must return ZERO rows (no triggered table may lack the column).
select c.relname as still_broken
from pg_trigger tg
join pg_class c     on c.oid = tg.tgrelid
join pg_namespace n on n.oid = c.relnamespace
join pg_proc p      on p.oid = tg.tgfoid
where n.nspname = 'public'
  and p.proname = 'set_updated_at'
  and not tg.tgisinternal
  and not exists (
    select 1 from pg_attribute a
    where a.attrelid = c.oid
      and a.attname  = 'updated_at'
      and not a.attisdropped
  );
