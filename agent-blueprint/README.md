# BOSS-1 — Your Personal Growth Agent (Start Here)

> Goal: one AI system that knows who you are by name, coaches you through seven advisor
> masks (Board of Directors Chief of Staff, Hormozi + Leila execution, Codie Sanchez
> cashflow, Musk first-principles, Karpathy engineering, MIRROR, environment), plans your
> exam sprint, tracks your growth in blocks, and pushes you to the standard you set for
> 12 months — on a student's budget.

## What is in this folder

| File | What it is |
|---|---|
| `01-DEEP-RESEARCH.md` | The research: how to actually build this (APIs, models, memory, cost, privacy, security) |
| `02-PERSONAS.md` | The advisor roster, with the system prompts that enforce it |
| `03-TWELVE-MONTH-PLAN.md` | The chunked 12-month plan the agent enforces + curriculum |
| `04-BUILD-PLAN.md` | Concrete build order: repo layout, features in order, dashboard spec |
| `05-DASHBOARD-AND-PIPELINE.md` | The dashboard design system and the SYNC→PLAN→REPS→REVIEW→MEMORY→WEEK pipeline |
| `06-BOARD-DOCTRINE.md` | **The doctrine.** Every named framework, who it belongs to, what is VERBATIM / PARAPHRASE / INTERPRETATION, the brutal-truth engine, and the forbidden list of claims the system must never emit |
| `07-STUDY-FOCUS-SYSTEM.md` | Evidence-based exam planning + anti-distraction: retrieval practice, spaced repetition, deep-work blocks, the distraction attack surface, and the exam sprint spec |
| `10-EXAM-RECOVERY-TO-70.md` | The six-unit recovery plan: gap analysis per unit, the 70+ sprint protocol, where to get real materials, the brutal outcomes arithmetic, and the agent's behaviour during exam season |
| `08-HOSTING-AND-SUPABASE.md` | Deploying on Vercel/Netlify + Supabase: the SQL, RLS, keys, function limits, cost, and the honest Vercel-vs-Netlify verdict |
| `09-PRODUCTIVITY-OS.md` | Why accountability systems fail, the minimum effective loop, the five daily gates, ranked metrics with anti-gaming rules, and the 4-phase 12-month arc |

## Where the code lives

| Path | What it is |
|---|---|
| `web/` | The product: Next.js 15 + TypeScript + Tailwind. Runs on Netlify/Vercel. |
| `web/lib/brain.ts` | The same brain, in TypeScript: Groq → Gemini cascade, the persona/law assembly, memory harvest |
| `web/lib/personas.ts` | The advisor bodies + the GROUNDING_LAW, SUPERVISOR_LAW and attribution law |
| `web/lib/master-profile.ts` | His own words → the operating context every advisor reads |
| `web/lib/store.ts` | One store, two backends: Supabase (hosted) or the Python CLI (local) |
| `web/scripts/seed.ts` | One command that seeds his profile, exam units, projects and memories into Supabase |
| `boss-agent/` | The local Python twin: Google OAuth sync, SQLite truth, the same brain |
| `supabase/migrations/0001_boss_schema.sql` | **The SQL to run in the Supabase SQL editor** (13 tables, RLS, indexes, FTS) |
| `DEPLOY.md` | Step-by-step: SQL → keys → seed → Netlify/Vercel, with cost |

## The one-sentence version of the research

You do **not** need to buy anything to start: Groq's free tier gives you a fast
`gpt-oss-20b` endpoint, Supabase gives you Postgres + auth + RLS on a free project, and
Netlify/Vercel host the app for free — so v1 costs **$0/mo**. The hard part is not the tech.
The hard part is **doing what the board tells you**.

## Brutal truth #1 (read twice)

No agent can give you discipline. What an agent *can* do:

1. **Kill ignorance of the plan** — you always know your ONE problem of the week.
2. **Kill hiding** — it sees your calendar and email every day. You cannot lie to yourself and forget.
3. **Kill drift** — it scores every week (streak, reps shipped, % of planned blocks executed) and it will hurt your feelings with math, not opinions.

Discipline still comes from you pressing "Start" on the session. The agent just makes quitting visible.

## Brutal truth #2

"Ahead of 99% of people" is a math problem, not a talent problem.
3 hours of focused reps/day × 350 days = **1,050 hours in one year**. Almost nobody in your
environment is doing that on design + sales + AI simultaneously with tracking. The top 1% isn't
a mystery — it's a boring spreadsheet. This agent IS the spreadsheet.

## Run order

1. Read `01-DEEP-RESEARCH.md` (10 min).
2. Read `03-TWELVE-MONTH-PLAN.md` and argue with it in the agent's journal — accept it or burn it. Plan objection is allowed once. Then follow it for 90 days minimum.
3. Build v1 following `04-BUILD-PLAN.md` (weekend project, ~$0).
4. First session with the agent: paste `02-PERSONAS.md` prompts in. Ask each advisor the same question. Compare answers. That's how you learn what each lens does.
