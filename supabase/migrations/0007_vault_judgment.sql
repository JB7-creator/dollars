-- ============================================================================
-- 0007 — THE VAULT: strict verdicts on private thought dumps
-- ============================================================================
-- Adds a jsonb column to public.thoughts holding the board's structured
-- judgment: { label, verdict, what_evidence_says, accountability_pct, next_step }.
-- Lifecycle: status 'inbox' (dumped, awaiting verdict) -> 'classified'
-- (judged) -> 'dismissed' (user closed it). RLS is already enabled on the
-- table by 0005; adding a column does not touch any policy.
-- Idempotent.
--
-- RUN: Supabase -> SQL Editor -> paste whole file -> Run. The verify query
-- must return one row (column_name = judgment).
-- ============================================================================

alter table public.thoughts
  add column if not exists judgment jsonb;

-- VERIFY — must return exactly one row.
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name   = 'thoughts'
  and column_name  = 'judgment';
