# PROJECT_STATE — BOSS → DOLAS Transformation

**Date started:** 2026-12-26
**Repo:** https://github.com/JB7-creator/dollars (single branch `main`)
**Target:** DOLAS — evidence-driven Personal Strategic Planning Intelligence

---

## Current state (Stage 0)

### Verified baseline
- `cd web && npm run build` — **passes** (14 static pages, 9 API routes, no type errors).
- Supabase schema (0001–0004): RLS enabled on all 13 tables with `auth.uid() = user_id`
  policies. `profiles.id` references `auth.users(id)` — **the schema assumes real auth**.
- Live Supabase project `cxhprqxeagyohooiilfc` holds real seeded data (5 projects, memories).

### Confirmed defects (first-hand, file:line)
| # | Defect | Evidence |
|---|--------|----------|
| D1 | No server-side authentication — identity is an env var; anyone hitting the API can read/write everything via service role | `web/lib/supabase.ts:33-36` (`ownerId()` reads `BOSS_USER_ID`), all API routes |
| D2 | Revenue hardcoded to zero | `web/lib/store.ts:527` (`const revenue = 0`) despite `revenue` table existing |
| D3 | Python-mode store ops silently return empty / no-op (exams, study, distractions, projects, pipeline) | `web/lib/store.ts:339, 357-358, 375-376, 390-391, 407-408, 434-435, 456-457, 492` |
| D4 | "Weekly" metrics = last 7 **recorded** rows, not calendar week | `web/lib/store.ts:504` (`daily.slice(-7)`), `:184-199` (`repsRange`) |
| D5 | Streak/date math uses UTC `toISOString()`, breaks local-day boundaries | `web/lib/store.ts:173, 186, 362, 514` |
| D6 | `search_transcripts` RPC has no user filter in its body (safe only because invoker-rights RLS applies; unsafe via service role) | `supabase/migrations/0001:330-339`, `web/lib/store.ts:271-285` |
| D7 | `transcript_count` = length of last 12 turns, not a real count | `web/lib/store.ts:542` |
| D8 | Python CLI `mistake` command crashes: `db.add_memory` does not exist | `boss-agent/cli.py:271` vs `boss-agent/db.py:122,129` |
| D9 | Stale duplicate migration copy (older, no `projects` table) can be run by mistake; DEPLOY doc claims it is current | `boss-agent/supabase/migrations/0001_boss_schema.sql`, `agent-blueprint/08:341-344` |
| D10 | Migration 0004 skips the revoke/grant hardening + `(select auth.uid())` initplan used everywhere in 0001 | `supabase/migrations/0004:23-39` vs `0001:302-322` |
| D11 | Python `revenue_total` is all-time but rendered beside weekly stats (mislabeled window) | `boss-agent/kpi.py:46,56-58` |
| D12 | Python `sync_all()` deletes the email cache before insert (data loss on partial failure); calendar events never persisted | `boss-agent/db.py:107`, `boss-agent/sync.py:101-112` |
| D13 | `handle_new_user` trigger may silently fail → new users get no profile row and the onboarding gate blocks | `supabase/migrations/0001:341-359` |
| D14 | Onboarding gate is a heuristic: any `name` value flips `onboarded=true` | `web/lib/store.ts:36` |
| D15 | Morning/evening briefs never render: `stateSnapshot` never loads `plans`, `getPlan` is dead code | `web/lib/store.ts:297-323, 495-555` |
| D16 | `onboarded` excluded from API EDITABLE — DB flag never set; gate opens only via the D14 fabrication | `web/app/api/profile/route.ts:7-11` |
| D17 | `phase` (exam mode) unreachable from the app — exam-override prompt branch can never activate | `web/lib/personas.ts:88-94`, `profile/route.ts:7-11` |
| D18 | Memory harvest runs after response return with no waitUntil — facts silently lost on serverless | `web/app/api/ask/route.ts:67-75` |
| D19 | Provider cascade has a shared 180s budget vs Netlify's hard 60s function ceiling | `web/lib/brain.ts:222`, `netlify.toml:3-5` |
| D20 | `/api/write` no validation: negative counts accepted, `Number(body.count \|\| 1)` turns 0 into 1 | `web/app/api/write/route.ts:22-25` |
| D21 | DailyOS persist marks slot done before server writes; responses never checked; clobbers manual `logDay` rows | `web/components/daily-os.tsx:63-96` |
| D22 | Heatmap renders 42 days from a 35-day query window | `web/components/metrics.tsx:83-96` vs `store.ts:498` |
| D23 | Study logger records ≥1 minute even for 0-second blocks; type always "study" | `web/app/(app)/study/page.tsx:81-83` |
| D24 | DailyOS claims a 10h schedule but hardcodes 10.5h | `web/lib/skills-data.ts:228-274` |
| D25 | Rep tracks mismatch scheduled work (review→content, ai_training→pitch) | `web/components/daily-os.tsx:83` |
| D26 | Two divergent ADVISOR registries (types.ts vs personas.ts) | `web/lib/types.ts:68-76`, `web/lib/personas.ts:353-361` |
| D27 | Memory search is client-side over the last 12 turns only; FTS RPC unused | `web/app/(app)/memory/page.tsx:25-31` |
| D28 | `/api/health` leaks infra facts (backend mode, env gaps, cascade) to anonymous callers | `web/app/api/health/route.ts:20-33` |
| D29 | RLS never exercised: anon client dead code, service role on 100% of paths | `web/lib/supabase.ts:26-30`, all store functions |
| D30 | Mobile layout unhandled: fixed 220px sidebar, no breakpoints | `web/components/rail.tsx:42` |
| D31 | Pipeline gates: `reps` green unconditionally; `plan`/`review` green on LLM success only; `memory` gate never settable in hosted mode (stage vocabulary mismatch) | `web/app/api/pipeline/route.ts:31-77`, `web/lib/pipeline-view.ts:12-19` |
| D32 | "Private — local only" journal claim false (entries go to Supabase) | `web/app/(app)/journal/page.tsx:34` |
| D33 | `logDay` never writes `hours`; `study_minutes_week` is a 14-day total; `distractions_week` is 30-day | `web/lib/store.ts:174-177, 526+550-551` |
| D34 | `set_updated_at` trigger attached to `study_sessions` which has no `updated_at` column — every UPDATE on that table fails (`record "new" has no field "updated_at"`); fixed by migration 0006 | `supabase/migrations/0001_boss_schema.sql:132-142,276` |
| D35 | `remap_legacy_user.sql` used psql `\set`/`:'var'` syntax which the Supabase SQL editor cannot run; rewritten as pure PL/pgSQL | `supabase/scripts/remap_legacy_user.sql` |
| D36 | NVIDIA cascade fallback model `nemotron-nano-3-30b-a3b` end-of-life 2026-09; replaced with `nemotron-3.5-lightning-30b-a3b` (probed OK) | `web/lib/brain.ts:74` |

Full audit record: `docs/AUDIT.md` (scope, method, headline conclusions).

### Key architectural finding
The Python agent (`boss-agent/`) and the TypeScript store duplicate a backend with no feature
parity. The Supabase schema was designed for real auth that the app never wired up.
**Decision: one canonical TypeScript/Supabase backend.** The Python CLI bridge (`lib/boss.ts`
path in store.ts) is deprecated; `boss-agent/` remains as a local CLI/tool but is not part of
the web runtime. Rationale: D3's silent no-ops, dual-write divergence, and the explicit brief
(§14: "Do not duplicate the intelligence system across Python and TypeScript").

---

## Stage plan

| Stage | Scope | Status |
|-------|-------|--------|
| 0 | Repository audit + architecture assessment | **done** (docs/ARCHITECTURE.md, defect register D1–D33) |
| 1 | Stabilization: real Supabase auth on API routes, fix defects, verified writes | **done + browser-verified** (11/11 Playwright security checks) |
| 2 | Personal intelligence: conversational onboarding, profile, goal hierarchy (annual→daily) | **done** (interview API+UI, /api/goals+tree UI, direction panel) |
| 3 | Development tracks, milestones, tasks, calendar-aware scheduling, adaptive replanning | schema + availability engine landed; planner UI pending |
| 4 | Seven knowledge-based lenses + central orchestrator, evidence requirements | **core done** (7 validated lenses, orchestrator, /api/intelligence + board page; evidence-library wiring lands with Stage 6) |
| 5 | Behavioural intelligence, focus support, analytics, review cycles | pending |
| 6 | Thought Inbox + dictation provider abstraction + cited web research | **core done** (The Vault: /vault voice+typed dumps, Groq Whisper dictation via /api/transcribe (key-probed), strict evidence-grounded verdicts via /api/thoughts + thoughts.judgment (0007); cited research pending) |
| 7 | Business/opportunity intelligence connecting projects to goals | pending |
| 8 | Interface transformation on existing gold/deepblue identity | pending |

### Stage 1 progress
Landed (verified by `npx tsc --noEmit` clean, `npm run build` passing, `npm test` 8/8):
- Real auth: `@supabase/ssr` cookie sessions, `lib/auth.ts` requireUser() on every API
  route, `middleware.ts` protecting the app, `/login`, `/auth/signout`. Env-var identity
  (`ownerId()`) deleted from request paths. RLS now actually enforced end-to-end (D1, D29).
- `lib/store.ts` rewritten: session-scoped Ctx, Python bridge removed (one canonical
  backend), calendar-week KPIs, local-date keys, revenue read from table (D2), plans loaded
  into snapshot (D15), real transcript count (D7), schedule_blocks wired (D-e).
- `lib/dates.ts` + 8 unit tests: local-day keys, Monday-based calendar weeks, streaks (D4,
  D5, D7, D22).
- `lib/rate-limit.ts` + provider_usage telemetry: per-minute limits on AI endpoints, honest
  usage records.
- API routes rewritten with zod validation + auth: state, profile (PATCH, onboarded/phase/
  master_profile now accepted — D16, D17, D-h), write (typed discriminated union — D20),
  projects, ask (rate limit, `after()` harvest — D18, honest turn-log warnings), pipeline
  (evening scores TODAY — D4d; week gate actually runs the board; reps/memory gates verified
  from DB; sync gate honest about unavailability — D31, D-i), schedule (new), avatar (session
  storage path), health (boolean-only, no recon — D28).
- masterContext now consumes `master_profile` (D-h). Brain budget 180s → 45s (D19).
- Advisor registries unified (D26). Onboarding posts real `onboarded` flag + checks side
  writes (D16). Seed script adds the 5 DOLAS development tracks. `lib/boss.ts` deleted.
- DOLAS schema migration `0005_dolas_core.sql` (17 new tables, 0001-grade RLS, re-hardens
  schedule_blocks per D10) + one-time `supabase/scripts/remap_legacy_user.sql`.
- Sign-out in the rail; DOLAS branding on onboarding/login/rail.
- Browser verification (Playwright, production build, 11/11): unauthenticated pages
  redirect to /login; /api/{state,write,ask,profile,pipeline} all return 401 JSON without a
  session; bad credentials get honest errors; /api/health leaks nothing (D28). En route:
  found and killed a stray `next dev` process corrupting the production .next build.

### Stage 2/3 progress
- `lib/dolas-store.ts`: goals (self-referencing hierarchy), dev tracks, onboarding answers —
  session-scoped, verified writes.
- `app/api/onboarding`: conversational interview (GET = known/missing map; POST = one turn).
  LLM structured extraction via new `askJson` (JSON-mode cascade call + zod validation);
  saves ONLY user-stated values; never invents; dedupes goals; flips the real `onboarded`
  gate when the interview completes. Rate-limited via classification telemetry.
- `app/api/goals`: full CRUD with zod validation + verified writes.
- Advisors now receive a "WHERE THIS IS GOING" context block (active annual goals + children)
  and a "HOW HE ACTUALLY OPERATES" block (self-reported behavioural patterns) — brief §3/§6.
- `lib/planning/availability.ts` + 9 unit tests: deterministic free-window computation from
  weekly commitments + one-off events (Monday-aligned weeks, all-day events, merged
  overlaps, minimum-block filtering). The planner will never let an LLM do this math.

## Engineering rules (from brief §18 — binding)
Inspect before changing · no fake functionality · every metric traceable · every DB write
reports success/failure honestly · typed schemas · tests for calculations and API routes ·
production build before completion · never weaken auth/RLS · never claim an untested
integration works.

## Assumptions (conservative, documented)
1. Single-user product for now (Billy), but implemented with real per-user auth so it is
   multi-user-correct by construction.
2. Existing Supabase data is preserved. Auth migration: user signs in with their existing
   Supabase email/password account; existing rows keyed to `BOSS_USER_ID` are remapped to the
   real `auth.uid` by a documented one-time migration script (run manually, verified, idempotent).
3. Google Calendar integration (§7) is designed-for but deferred until the internal
   calendar/schedule model is solid; manual entry is the default path.
4. Research providers are pluggable; when none is configured the app says so honestly (no
   fabricated research).
