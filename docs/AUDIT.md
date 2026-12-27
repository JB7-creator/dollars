# Stage 0 Audit Record — BOSS repository (2026-12-26/27)

Audit method: first-hand reads of the full data layer, API surface, and schema, plus two
exhaustive subagent audits (TypeScript web app; Python agent + Supabase migrations +
blueprint docs). The complete defect register lives in `../PROJECT_STATE.md` (D1–D33) with
file:line evidence for every finding. This file records what was audited and the headline
conclusions.

## Scope audited

| Area | Files |
|---|---|
| TypeScript app | `web/lib/*` (store, brain, boss, master-profile, supabase, types, personas, skills-data, pipeline-view), `web/app/api/*` (8 routes), `web/app/**/page.tsx` (14 pages), `web/components/*` (13 components), `web/scripts/seed.ts`, configs |
| Python agent | `boss-agent/*.py` (11 modules), `boss-agent/personas/*.md` (7 personas), README |
| Database | `supabase/migrations/0001–0004` (tables, columns, RLS, indexes, triggers, FTS) |
| Ops & doctrine | `DEPLOY.md`, `agent-blueprint/01–10`, `netlify.toml`, `.env.example` |

## Headline conclusions

1. **Security was the critical failure (D1/D29).** No authentication existed: identity came
   from a `BOSS_USER_ID` env var and every API route ran on a blanket service-role client —
   an effectively public superuser API (read, write, and LLM-budget burn). The Supabase
   schema itself was auth-ready (RLS, `auth.uid()` policies), but no code path ever
   exercised it. Fixed in Stage 1: cookie-session auth, `requireUser()` on every route,
   middleware, service role restricted to one-shot scripts.

2. **Silent dishonesty was systemic (D2/D3/D20/D21/D31).** Revenue hardcoded to `$0` while a
   `revenue` table sat unused; Python-mode store functions returned empty records while the
   write endpoint reported `{ok:true}`; schedule completion was recorded client-side before
   server writes, which were never checked; pipeline gates turned green without evidence.
   Fixed in Stage 1: verified writes, calendar-honest metrics, evidence-verified gates,
   honest `unavailable` states.

3. **Date math was wrong three different ways (D4/D5/D7/D22).** UTC vs local day keys, a
   "week" defined as the last 7 logged rows, and the evening review scoring "today" from
   weekly aggregates. Fixed with `lib/dates.ts` (unit-tested) and a calendar-week snapshot.

4. **The Python/TypeScript duplication was unfixable drift (D3, parity audit).** The Python
   agent held features with no Supabase home (rolling chat summary, email cache, provider
   health) and the web held features Python lacks (study, projects, time blocks, avatars).
   Decision: one canonical TypeScript/Supabase backend; Python bridge deleted from the web
   runtime; `boss-agent/` remains a standalone local tool.

5. **Genuinely valuable assets preserved.** The RLS schema pattern (revoke/grant, initplan,
   generated user_id mirror), the 15-table data model, the persona/lens prompt doctrine
   (attribution taxonomy, anti-shame rails), the study science (weight × (5−confidence)
   allocation), the design system, and the live seeded user data.

## What Stage 1 changed

See `../PROJECT_STATE.md` → "Stage 1 progress". Auth, verified writes, calendar math, rate
limiting, schema migration 0005, and the honest-gate rework. Remaining known-open items are
tracked there and in the stage plan.
