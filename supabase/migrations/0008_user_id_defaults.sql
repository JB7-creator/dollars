-- ============================================================================
-- 0008 — HARDENING: user_id defaults to the session user (auth.uid())
-- ============================================================================
-- WHY: the application insert layer was writing rows without user_id. The
-- RLS with-check policies evaluate BEFORE the not-null constraint, so a
-- missing user_id surfaced as:
--   `new row violates row-level security policy for table "goals"`
-- (and silently killed provider_usage telemetry — the rate limiter counts it).
--
-- FIX: every public table's user_id column now defaults to auth.uid(). With
-- a signed-in request, an insert that forgets user_id gets the session uid
-- automatically and passes ownership by construction. This does NOT weaken
-- RLS: the policies still reject any row whose user_id differs from the
-- session, and service-key scripts always set user_id explicitly.
--
-- Idempotent — only touches columns that have no default yet. The generated
-- profiles.user_id column is skipped automatically.
--
-- RUN: Supabase -> SQL Editor -> paste whole file -> Run. The verify query
-- at the end must show every table with a default, and ZERO with none.
-- ============================================================================

do $$
declare
  r record;
begin
  for r in
    select c.relname as table_name
    from pg_attribute a
    join pg_class c     on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where n.nspname = 'public'
      and c.relkind = 'r'
      and a.attname = 'user_id'
      and a.attnum > 0
      and not a.attisdropped
      and a.attgenerated = ''     -- skip generated columns (profiles.user_id)
      and d.oid is null           -- only columns that have no default yet
  loop
    execute format(
      'alter table public.%I alter column user_id set default auth.uid()',
      r.table_name);
    raise notice 'user_id default (auth.uid()) set on public.%', r.table_name;
  end loop;
end $$;

-- VERIFY — every row must show a non-empty default; the second query must
-- return ZERO rows.
select table_name, column_default
from information_schema.columns
where table_schema = 'public' and column_name = 'user_id'
order by table_name;

select c.relname as still_missing_default
from pg_attribute a
join pg_class c     on c.oid = a.attrelid
join pg_namespace n on n.oid = c.relnamespace
left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
where n.nspname = 'public'
  and c.relkind = 'r'
  and a.attname = 'user_id'
  and a.attnum > 0
  and not a.attisdropped
  and a.attgenerated = ''
  and d.oid is null;
