# Deep Research + Spec — Dashboard as Command Center, Agent as Pipeline

> Written Nov 2026, to answer: "the dashboard has no visuals, it's a poor dashboard."
> Principles below are named, established works (not hype), each one translated into a
> concrete spec decision for BOSS.

---

## 1. Why the current dashboard feels weak (diagnosis)

| Symptom | Real cause | Fix |
|---|---|---|
| "No visuals" | Only 4 metric numbers + 2 default charts | Purpose-built visual grammar: progress rings, 5-week heatmap, day timeline, pipeline stage strip |
| "Poor" | No hierarchy: every element is the same visual weight | One hero (ONE PROBLEM), one ring row, one pipeline strip, then details — Tufte's data-ink ratio: remove chrome, keep signal |
| Feels like a form | No sense of *state over time* | Heatmap + weekly bars + streak flame + revenue trend |
| No sense of a system | Nothing shows the agent's *work* | Pipeline page: SYNC → PLAN → REPS → REVIEW → MEMORY with gates, plus one-click "run stage now" |
| No feedback | User can't tell if the brain is alive | Provider health board (green/red per tier, last call time, last error) |

## 2. Named principles → spec decisions

1. **Tufte, data-ink ratio** — "Above all else show the data." → no stock Streamlit chrome;
   custom CSS components, no decorative filler, numbers centered in cards with one label.
2. **Miller's Law (7±2)** — chunk the dashboard: Command page shows exactly 4 headline
   numbers, 1 problem, 1 plan, 1 pipeline strip. Everything else is one click away.
3. **Carroll's Minimalist Design** — the shortest path from intent to action: every page
   ends in an action (log a rep, run a stage, ask an advisor).
4. **North Star metric (Sepoy)** — one metric that matters: **weekly execution %** (planned
   blocks actually executed). Rings/streak/revenue are supporting metrics. The hero card
   shows the North Star prominently; the rest proves it.
5. **Cognitive load theory** — working memory is tiny: max 5 items per panel; long lists
   collapse to "show top 5 + count".
6. **Jakob's Law** — consistent placement: hero → rings → panels → actions, on every page.
7. **Habit formation (Clear)** — cues: the pipeline strip shows *today's expected action*;
   the dashboard is opened at a fixed time; streak + heatmap provide immediate feedback.
8. **Atari/Retro Loop (Klark)** — prompt → action → reward → update: ask advisor → get
   next action → log the rep → see the ring move → memory updates. The UI must make the
   loop visible, otherwise behavior decays.
9. **Deliberate practice (Ericsson)** — feedback must be immediate and specific; the evening
   scorecard says "3/4 blocks" not "keep going up".
10. **Attention residue (Leroy)** — one problem at a time is a UI constraint: the ONE PROBLEM
    is the hero of every page; secondary goals are not rendered at all.

## 3. Visual grammar (tokens)

```
gold      #D4AF37   accents, primary actions, "today"
gold-deep #B8912C   hover, gradients, heatmap top
black     #0B0B0C   sidebar, headings, data ink
navy      #0A1F44   body text (blue-ish font requirement)
paper     #F7F4EC   cards, secondary panels
line      #E6DCAF   borders, grid lines
green     #1F7A4D   done / healthy
red       #B3261E   missed / failed
```

Layout rules: 12-column grid, 4 headline cards, 2-column panels, no card taller than the
viewport fold's 60%, mobile-first (st.columns stacks on narrow screens).

## 4. Page spec (MVP scope)

- **Command** (default): greeting + date · ONE PROBLEM hero · 4 rings (streak, week
  execution = North Star, reps, revenue) · pipeline strip · today's timeline (calendar) ·
  inbox actions · today's brief (DRILL plan cached by the pipeline) · quick rep buttons.
- **Pipeline**: 5-stage strip with gates + run buttons · latest morning brief · latest
  evening scorecard · latest weekly multi-advisor review · provider health board.
- **KPIs**: 5-week heatmap (GitHub-style, 35 cells, hover titles) · weekly execution bars ·
  reps by track · revenue trend · all-time table.
- **Chat**: persona picker (6 advisors) · grounding-law reminder chip · memory++ badge.
- **Memory**: identity form · "how I describe myself" generator · facts as cards + forget.
- **Journal**: private writing + MIRROR review.

## 5. The pipeline (code = life)

The agent is a **state machine with gates**, not a chatbot with buttons:

```
SYNC ──► PLAN ──► REPS ──► REVIEW ──► MEMORY
 │        │        │         │          │
gates: tokens  plan exists  execution  facts
        fresh   for today    logged     extracted
```

- **morning** stage: sync calendar/email (if OAuth connected) → ask DRILL for today's plan →
  cache in `plans` table → dashboard hero shows it.
- **evening** stage: compute today's execution % → ask MIRROR for a scorecard (data-driven)
  → cache → streak updates.
- **week** stage: 6 advisors answer one weekly question → cached → you read one page.
- **memory** stage: after any advisor call, the harvester extracts durable facts → injected
  into every future call (the loop that makes the agent "know" you).

Windows Task Scheduler installs the morning (07:00) and evening (21:30) stages so the
pipeline runs without you (see `install_tasks.ps1`). This is the difference between a
"tool you open" and a "system that runs".

## 6. What I deliberately did NOT build (MVP discipline)

- No vector DB / embeddings (12–40 memory facts fit in context; add sqlite-vec when >200).
- No React/Next.js frontend (Streamlit + CSS is 10× faster to ship; port the same spec
  later as your design portfolio piece).
- No SMS/push notifications (one less dependency; the dashboard + streak is enough).
- No multi-user auth (single-user local tool; exposing it later needs real security work).
