-- ============================================================================
-- BOSS v3 — Post-Exam Skill Sprint, Dynamic Phase & 10-Hour Time-Block OS
-- ============================================================================

alter table public.profiles
  add column if not exists phase text not null default 'skill_sprint';

create table if not exists public.schedule_blocks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  d          date not null default current_date,
  slot_key   text not null,
  start_time text not null,
  end_time   text not null,
  track      text not null,
  title      text not null,
  status     text not null default 'pending', -- pending | done | skipped | replanned
  proof      text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, d, slot_key)
);

alter table public.schedule_blocks enable row level security;

drop policy if exists "schedule_blocks_select_own" on public.schedule_blocks;
create policy "schedule_blocks_select_own" on public.schedule_blocks
  for select using (auth.uid() = user_id);

drop policy if exists "schedule_blocks_insert_own" on public.schedule_blocks;
create policy "schedule_blocks_insert_own" on public.schedule_blocks
  for insert with check (auth.uid() = user_id);

drop policy if exists "schedule_blocks_update_own" on public.schedule_blocks;
create policy "schedule_blocks_update_own" on public.schedule_blocks
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "schedule_blocks_delete_own" on public.schedule_blocks;
create policy "schedule_blocks_delete_own" on public.schedule_blocks
  for delete using (auth.uid() = user_id);

drop trigger if exists set_updated_at_schedule_blocks on public.schedule_blocks;
create trigger set_updated_at_schedule_blocks
  before update on public.schedule_blocks
  for each row execute function public.set_updated_at();
