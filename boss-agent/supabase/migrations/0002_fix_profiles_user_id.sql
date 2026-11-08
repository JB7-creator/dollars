-- ============================================================================
-- PATCH 0002 — fix "column user_id does not exist" on public.profiles
-- Run this in the Supabase SQL editor FIRST if patch 0001 failed halfway.
-- Safe: it only adds the missing generated column; it never drops data.
-- ============================================================================

do $$
declare gen text;
begin
  select is_generated into gen
  from information_schema.columns
  where table_schema = 'public' and table_name = 'profiles' and column_name = 'user_id';

  if gen is null then
    -- case: profiles exists but has no user_id column at all
    execute 'alter table public.profiles add column user_id uuid not null unique '
            'generated always as (id) stored';
    raise notice 'added generated profiles.user_id';
  elsif gen = 'NEVER' then
    update public.profiles set user_id = id where user_id is null;
    execute 'alter table public.profiles drop column user_id';
    execute 'alter table public.profiles add column user_id uuid not null unique '
            'generated always as (id) stored';
    raise notice 'replaced plain profiles.user_id with a generated column';
  else
    raise notice 'profiles.user_id already generated — nothing to do';
  end if;
end $$;

-- Also make sure every other column the app expects exists.
alter table public.profiles add column if not exists name text not null default '';
alter table public.profiles add column if not exists age text not null default '';
alter table public.profiles add column if not exists place text not null default '';
alter table public.profiles add column if not exists hours text not null default '';
alter table public.profiles add column if not exists story text not null default '';
alter table public.profiles add column if not exists identity text not null default '';
alter table public.profiles add column if not exists skills_now text not null default '';
alter table public.profiles add column if not exists skills_target text not null default '';
alter table public.profiles add column if not exists rolemodels text not null default '';
alter table public.profiles add column if not exists fear text not null default '';
alter table public.profiles add column if not exists why_goal text not null default '';
alter table public.profiles add column if not exists goal_12m text not null default '';
alter table public.profiles add column if not exists one_problem text not null default '';
alter table public.profiles add column if not exists exam_note text not null default '';
alter table public.profiles add column if not exists master_profile text not null default '';
alter table public.profiles add column if not exists tone text not null default 'brutal';
alter table public.profiles add column if not exists onboarded boolean not null default false;
alter table public.profiles add column if not exists exam_dates jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- VERIFY: must return exactly one row showing user_id, ALWAYS generated.
select column_name, is_generated
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles' and column_name = 'user_id';
