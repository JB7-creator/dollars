# DOLAS Architecture — from BOSS to Personal Strategic Planning Intelligence

> Stage 0 deliverable. Written from the consolidated repository audit (first-hand reads +
> two subagent audits). Implementation follows the stage plan in `../PROJECT_STATE.md`.

## 1. What exists today (assessment)

**Keep — genuinely useful, verified working:**
- Next.js 15 / React 19 / TS / Tailwind app that builds clean; dark gold/deepblue design
  system with documented contrast rules (`boss-agent/theme.py:3-13`, `web/tailwind.config.ts`).
- Supabase schema: 15 tables, correct RLS everywhere (`auth.uid() = user_id`,
  revoke-before-grant, `(select auth.uid())` initplan in 0001), auth-ready data model
  (`profiles.id → auth.users.id`).
- Real user data on live Supabase project: profile, 5 projects, 14 durable memories.
- The **doctrine**: `agent-blueprint/06-BOARD-DOCTRINE.md` defines the attribution taxonomy
  (VERBATIM / PARAPHRASE / INTERPRETATION / LEGEND / FORBIDDEN) DOLAS must inherit; `07` the
  study science (retrieval, spaced repetition, weight × (5−confidence) allocation, anti-gaming
  rules); `09` the minimum-effective-loop gates and anti-shame rails.
- Existing seed data and `study_sessions`/`exam_subjects`/`distraction_log` metrics that feed
  evidence-based academic planning.

**Fix — confirmed defects D1–D14** (see `../PROJECT_STATE.md`): env-var identity with blanket
service-role access (D1), hardcoded zero revenue (D2), silent no-op writes (D3), fake week
boundaries (D4/D5), broken Python CLI paths (D8), stale duplicate migrations (D9),
inconsistent 0004 hardening (D10), heuristic onboarding gate (D14).

**Retire:**
- The Python bridge inside the web app (`lib/boss.ts` + every `backend() === "python"`
  branch in `lib/store.ts`). It is the source of the silent no-ops, and it duplicates the
  intelligence layer. One canonical TypeScript/Supabase backend.
- `boss-agent/` remains as an optional local CLI for terminal use, but no web code path
  depends on it. Its useful knowledge (personas, doctrine, context assembly) is ported into
  the DOLAS lenses, not invoked across a process boundary.

## 2. Target architecture

```
┌────────────────────────── PRESENTATION (Next.js 15 / React 19) ──────────────────────────┐
│ Profile · Direction & Goals · Today · Calendar · Learning · Projects & Business          │
│ Intelligence Board · Thought Inbox · Analytics · Research & Evidence · Settings           │
└──────────────────────────────────────┬───────────────────────────────────────────────────┘
                                       │ typed API routes (all server-authenticated)
┌──────────────────────────────────────▼───────────────────────────────────────────────────┐
│ INTELLIGENCE (TypeScript, server-only)                                                   │
│  orchestrator → intent classification → context assembly → lens selection →              │
│  synthesis (ONE structured recommendation) → evidence citation → persistence             │
│  lenses/: strategy · business · operations · product · engineering · leverage · behaviour │
│  planner/: availability → weekly structure → daily schedule → adaptive replanning        │
│  reviewer/: daily / weekly / monthly reviews from recorded evidence only                 │
└───────────────────────┬──────────────────────────────────┬───────────────────────────────┘
                        │                                  │
┌───────────────────────▼──────────┐        ┌──────────────▼──────────────────────────────┐
│ PROVIDERS (modular, configured)  │        │ DATA (Supabase Postgres, RLS, verified)     │
│ llm/: groq → gemini → nvidia →   │        │ existing 15 tables preserved                │
│  openrouter cascade, JSON-mode,  │        │ + goals, dev_tracks, skills, milestones,    │
│  usage telemetry, fallbacks      │        │   tasks, availability, calendar_events,     │
│ research/: pluggable web search  │        │   thoughts, evidence, reviews,              │
│  (unconfigured ⇒ honest refusal) │        │   behaviour_events, assessments,            │
│ speech/: dictation abstraction,  │        │   opportunities, agent_meta, provider_usage │
│  typed text-entry fallback       │        └─────────────────────────────────────────────┘
└──────────────────────────────────┘
```

### Principles
1. **One backend.** All intelligence lives in server-side TypeScript. No Python/TS parity
   surface to maintain.
2. **Deterministic where possible.** Date math, availability computation, schedule assembly
   and KPI calculations are plain TypeScript functions with unit tests — LLMs narrate and
   adjust, they do not do arithmetic that can be computed.
3. **Evidence discipline.** Recommendations cite evidence rows (source, URL, retrieval date,
   type: fact/interpretation/hypothesis). Mentor principles are quoted only with documented
   attribution per the doctrine taxonomy. No fabricated research, statistics or quotations.
4. **Honesty gates.** Unconfigured research/dictation providers produce explicit "unavailable"
   states. Missing data is labelled "not recorded", never zero, never invented.
5. **Planning, not execution.** DOLAS recommends external tools and next actions; it never
   fakes completed work.
6. **Security by construction.** Every API route verifies a real Supabase session; every
   table keeps RLS; service role is only used inside verified-session routes and only for
   the authenticated user's rows.

## 3. Data model (migration 0005 `dolas_core` + 0006 hardening)

Existing tables stay untouched except where noted. New tables follow the 0001 security
pattern exactly (revoke/grant, 4 policies, initplan, indexes, updated_at triggers).

| Table | Purpose (stage) |
|---|---|
| `goals` | Self-referencing hierarchy: annual → quarterly → monthly → weekly → daily. Fields: `horizon`, `title`, `reason` (why it matters), `measurable_outcome`, `deadline`, `track_id`, `status`, `progress`, `sort_order`. (S2) |
| `dev_tracks` | Development tracks (academic, AI/ML, business, effectiveness, visibility + custom). Fields: `slug` (unique per user), `long_term_objective`, `time_budget_hours_week`, `priority`, `status`. Seeded with the 5 default tracks, removable. (S2/S3) |
| `skills` | Per-track skill inventory: `current_level` 1–5, `target_level`, `evidence`, `notes`. (S3) |
| `milestones` | Checkpoints under goals or tracks: `due_date`, `status`, `evidence`, `completed_at`. (S3) |
| `tasks` | The daily execution unit connected upward: `goal_id`, `track_id`, `milestone_id`, `d` (planned date), `minutes`, `priority`, `why` (capability developed), `status` (pending/done/skipped/moved), `completed_at`. (S3) |
| `availability` | Recurring weekly commitments: `weekday` 0–6, `start_time`, `end_time`, `kind` (class/work/commitment/rest), `title`, `valid_from/to`. (S3) |
| `calendar_events` | One-off events & deadlines: `d`, `start/end`, `kind` (exam/deadline/appointment), `source` (manual/google), `external_id`. (S3) |
| `thoughts` | Thought Inbox: `raw_text`, `kind` (idea/goal/task/project/research/reflection/decision/reminder), `source` (typed/speech), `status` (inbox/classified/saved/dismissed), `links` jsonb. (S6) |
| `evidence` | Evidence Library: `title`, `publisher`, `url`, `published_at`, `retrieved_at`, `key_findings`, `type` (fact/interpretation/hypothesis/recommendation), `report_id`. (S4/S6) |
| `research_reports` | Research question → structured answer with citations. (S6) |
| `reviews` | Daily/weekly/monthly/annual reviews: `kind`, `d`, `planned`, `actual`, `gaps`, `patterns`, `changes`, `next`, `metrics` jsonb. (S5) |
| `behaviour_events` | Procrastination/overwhelm/focus/motivation logs with trigger, intervention, outcome. (S5) |
| `assessments` | Practice questions + attempts: `questions` jsonb, `answers` jsonb, `score`, `feedback`, `is_past_paper` boolean (hard separation from generated questions). (S3) |
| `opportunities` | Business/product pipeline: problem, customer, market, differentiation, feasibility, validation plan, status idea→experiment→active→shipped→revenue, linked `project_id`. (S7) |
| `agent_meta` | kv store for rolling chat summary, provider health, sync timestamps (parity with Python `kv`). (S1) |
| `provider_usage` | LLM/research call telemetry: provider, model, kind, latency, tokens, ok. (S1) |

`revenue` (0001) becomes the source for revenue metrics (fixes D2). `schedule_blocks`
(0004) remains for fixed daily time-block structures; `tasks` is the flexible planning unit.
`profiles` gains onboarding fields as jsonb (`onboarding_answers`), avoiding column sprawl.

## 4. Intelligence design

### Orchestrator (S4)
`lib/intelligence/orchestrator.ts`:
1. **Classify intent** (fast LLM call, JSON): strategic / business / operational / product /
   technical / leverage / behavioural / planning / research / review.
2. **Select lenses**: everyday planning uses 1–2 relevant lenses; explicit "full board"
   requests run all seven. Lens selection is documented in the response.
3. **Assemble context** (ported from Python `build_context`): profile, KPIs (computed, not
   LLM-invented), active goals, today's plan, relevant evidence rows, recent journal.
4. **Synthesize**: one LLM call with the selected lenses' frameworks → **one** structured
   recommendation (decision, reasoning, next measurable step, evidence citations,
   trade-offs, confidence + what would change the answer).
5. **Persist** the turn with lens metadata for analytics.

### Lenses (S4)
Each lens is a typed module: `id`, `intellectualFoundation`, `documentedPrinciples[]`
(each with source reference and attribution class), `decisionFrameworks[]`, `useCases[]`,
`limitations[]` (mandatory counterarguments), `exercises[]`. Foundations per the brief §4
(Buffett/Munger, A.Hormozi, L.Hormozi, Jobs, Musk/Karpathy, Naval, Clear). No persona
impersonation; principles only, doctrine taxonomy enforced in prompts.

### Planner (S3)
Deterministic core (`lib/planning/`):
- `availability.ts`: weekly grid from `availability` + `calendar_events` minus rest.
- `allocator.ts`: deadline-aware task allocation (priority × deadline pressure × track
  budget), respecting the study allocation rule `weight × (5−confidence)` for exam subjects.
- `replan.ts`: the §7 adjustment workflow as an explicit function — record change →
  identify affected commitments → recompute availability → protect critical deadlines →
  reschedule → deprioritize → explain trade-offs (output includes the explanation).
- LLM role: describe, justify, negotiate trade-offs with the user — never compute the grid.

### Behavioural engine (S5)
Interventions map to evidence-based methods (implementation intentions, behavioural
activation, CBT-style reframing, habit stacking, environment design, task decomposition).
Rules: identify the likely barrier → propose one small starting action → record the event
→ pattern detection over time. Never diagnose; never shame; always one practical next step.

### Research (S6)
`lib/providers/research.ts`: pluggable search providers (env-configured). Each finding
stored as an `evidence` row with URL, publisher, dates, and classification. When no
provider is configured, research endpoints return an explicit `unavailable` response.
Reports separate facts / interpretations / hypotheses / recommendations.

## 5. Security model (Stage 1)

1. **Real auth**: Supabase email/password sign-in (the account already exists per DEPLOY.md).
   `@supabase/ssr` cookie sessions; middleware protects `(app)` routes; `app/login`.
2. **Server-side session verification** in every API route: `getUser()` from the cookie
   session; no route trusts client-supplied IDs. `ownerId()` env-var path deleted.
3. **Data access**: routes use the user's session client (RLS enforced end-to-end);
   service-role only where a trusted server job needs it, still scoped by verified user id.
4. **Data migration**: one-time documented script remaps existing rows from `BOSS_USER_ID`
   to the real `auth.uid` (idempotent, verified counts, reversible via backup).
5. **0006 hardening migration**: apply 0001's revoke/grant + initplan pattern to
   `schedule_blocks`; keep 0004 behaviour identical otherwise.
6. Rate limiting on expensive AI endpoints (per-user fixed-window counter in `agent_meta`).
7. Input validation with typed schemas (zod) on every route payload.

## 6. UX plan (S8 — preserves the existing identity)

Keep the gold/deepblue ink theme, Space Grotesk/Inter type, panel/chip/btn system.
Restructure navigation to the §13 eleven sections; home dashboard answers the seven
§13 questions from real data only. Empty/loading/error states are part of every component
contract. Meaningful charts: weekly execution trend, track progress, deadline pressure,
review history. No decorative fake stats — every number traces to a table.
