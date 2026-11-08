# Deep Research: Your Personal Growth Agent — Architecture, APIs, Cost, Privacy

> Researched Nov 2026, against live Google API pages and Mem0 docs where noted.
> Web search was unavailable during this session, so anything marked **[VERIFY]** must be
> double-checked against the linked page before you build.

---

## 1. What this agent actually is (pattern choice)

You described ~7 features. The beginner mistake is to build 7 "agents". The correct pattern for
v1 is: **one brain (one LLM), many masks (personas), one shared memory (SQLite), a few tools
(Gmail, Calendar, files)**.

- Chat with a persona = same model, different system prompt (free to build).
- "Growth tracking", "plan chunks", "brutal scoring" = structured JSON the brain writes to SQLite.
- "Grab calendar + email" = OAuth + a read-only sync into the same DB.
- Multi-agent frameworks (LangGraph, CrewAI, OpenAI Agents SDK) are for when you outgrow this.
  Skipping them for v1 saves you ~2 weeks of framework debugging. **[VERIFY current versions
  before you ever adopt: LangGraph 1.x / OpenAI Agents SDK docs]**

Why one brain wins for you: every advisor must share the SAME facts (your calendar gaps,
streaks, journal). Splitting into separate agents would split the truth. One DB + one model +
5 prompts = 5 viewpoints, 1 reality.

## 2. Model + API choice (Nov 2026 reality)

Pulled directly from Google's pricing & rate-limit docs (ai.google.dev, fetched today):

| Model | Free tier? | Paid, per 1M tokens in/out | Notes for you |
|---|---|---|---|
| **Gemini 3.8 Flash** | ✅ free tokens | $0.75 / $3.75 (through 2026) | Daily driver. Strong agent tier per Google |
| **Gemini 3.5 Flash-Lite** | ✅ free tokens | $0.30 / $2.50 | Cheap workhorse: daily summaries, routing |
| **Gemini 4 Argon** (flagship) | ❌ paid only | $2.00 / $10.00 (until Nov 30 2026; doubles after) | Weekly deep review, planning |
| Gemini 3.1 Pro Preview | ❌ paid only | $2.00 / $12.00 (≤200k ctx) | Alternative heavy brain |

Key findings that shape the build:

1. **Free tier is real but throttled.** Limits are per-project (RPM/TPM/RPD), can be checked
   by you in AI Studio (aistudio.google.com/rate-limits), reset midnight Pacific. **[VERIFY
   exact free RPM per model — the numbers shown are account-specific]**
2. **The privacy catch (important):** free-tier content "is used to improve our products".
   Your Gmail, calendar, and journal data would be sent to Google for training unless you pay.
   Mitigation for v1: keep the raw email/calendar in the local DB; send the model only
   extracted, minimal facts it needs for today's decision. Or budget ~$5–15/mo on Tier 1
   (billing) and your data stops being training fuel.
3. **News updates:** "Grounding with Google Search" = 5,000 free search requests/month on
   *paid* tiers shared across Gemini 3+ models ($14/1k after). On the free tier it's AI-Studio
   test-only. → For your "follow big AI companies" list, cheaper is RSS: Google News RSS
   (`https://news.google.com/rss/search?q=OpenAI+OR+Anthropic+OR+DeepMind+OR+Scale+AI`) is free
   and needs no API. Digest it with Flash-Lite daily.
4. **Alternatives (budget escapes):** OpenRouter free-model pool and Groq free tier can serve
   as backups **[VERIFY current free model lists — I could not web-search today]**; Ollama can
   run small models fully offline for the most private journal entries.

### Why Gemini-Flash first for you
Free tokens + native function calling (tools) + huge context + one SDK + good agentic tier.
For a CS student on $0 budget: correct call. Put `GEMINI_API_KEY` in a `.env` file, never in code.

## 3. Calendar + Email (the core "grab my life" feature)

Fetched from Google's live docs today:

- **Auth = OAuth 2.0, desktop client.** In Google Cloud console → Google Auth platform →
  Clients → Create → *Desktop app*. **New 2026 detail:** there is an explicit checkbox
  *"Use this client for an AI-powered agent"* when the app acts on your behalf — Google now
  treats agent clients as their own category, and the choice is permanent after create. Select
  it if your agent will send emails/create events. For read-only v1, a normal desktop client is fine.
- **Gmail quickstart** (working pattern, exact code from docs): scopes like
  `gmail.readonly`; credentials saved to `token.json`; libraries `google-api-python-client`,
  `google-auth-oauthlib`. First run opens a browser, you consent, done forever.
- **Calendar API**: REST, `events`, `calendars`, `calendarList` resources
  (developers.google.com/workspace/calendar). Use `calendar.readonly` first,
  `calendar.events` only when you let the agent *book* your deep-work blocks — which you should, eventually.
- **Outlook instead?** Microsoft Graph API is the equivalent if your school runs Office 365
  (`graph.microsoft.com/v1.0`, same OAuth idea). Pick the one that matches your real inbox.

**Sync design (simple + reliable):**
- A `python` script pulls last 7 days + next 7 days of events and last 50 emails every morning.
- Emails enter an "email_facts" table: from, subject, 2-line summary, was-I-required-to-act.
- The morning agent run reads facts, not threads.
- Everything local, kill-switch = delete token.json.

## 4. Memory (so the agent "knows you")

Fetched from docs.mem0.ai today: Mem0 is a hosted memory layer (add → auto-extract facts →
recall at query time; OSS self-host variant exists). Good later upgrade. **v1 needs less:**

- `SQLite` database: `profile` (goals, fear list, values), `weekly_report`, `daily_log`,
  `journal`, `email_facts`, `calendar_blocks`, `kpis`.
- A `facts.md` file of stable truths (read each session: ~500 tokens, free).
- This matches how memory layers work under the hood (extract → store → recall) with zero
  infrastructure. When it hurts, buy Mem0 or add `sqlite-vec` **[VERIFY]**.

## 5. Dashboards

| Option | Effort | Fit |
|---|---|---|
| **Streamlit (Python)** | ~2 days | v1 choice: chat page, today page, KPI charts — all free |
| Web (Next.js + shadcn) | 1–2 weeks | v2, when it's also a portfolio piece |
| CLI only | hours | honest fallback if laptop is weak |

Do Streamlit. It is also practice for your goal: the dashboard becomes item #1 in your design portfolio (you design it in Figma first — one bird, two skills).

## 6. Personal-data + security rules (non-negotiable)

1. `.env` file holds keys; `.gitignore` includes `.env` + `*.db` + `token.json` + `journal/`.
2. Least privilege: `gmail.readonly` before anything with "modify"/"send".
3. Your journal (fears, friends, doubts) stays local; send only what the current prompt needs.
4. No key, no DB, ever, in a public repo. This project is your proof you can be trusted with data — recruiters for AI/security roles care.
5. Weekly export (CSV) to a backup folder. Losing a year of streak data to a dead SSD is a real failure mode.

## 7. What self-help science actually says (foundation, no hype)

These are the named frameworks your agent should be built on (classic, verifiable, non-2025-hype):

- **Deliberate practice** (K. A. Ericsson) — specific sub-skills, immediate feedback, discomfort. The agent's job = schedule the *discomforting* reps, not comfortable reading.
- **Spaced repetition** (Ebbinghaus → modern) — retention is a schedule problem; Anki decks for AI/ML + sales scripts + design principles.
- **Habit shaping** (Atomic Habits, James Clear) — environment design beats willpower; "make it obvious, easy, attractive".
- **Ultralearning** (Scott Young) — aggressive self-directed projects with public output; your 12-month plan is one giant ultralearning project.
- **The one-problem rule** — attention residue: unfinished/context-switched work degrades the next block (Sophie Leroy's research). Your "one problem at a time" instinct is correct and should be *enforced*, not just intended.

## 8. Cost model (measured against 2026 pricing)

| Phase | Monthly cost |
|---|---|
| v1: free-tier Flash + local DB + Streamlit | $0 |
| v1.5: paid Tier 1 billing (privacy + headroom) | ~$5–15 |
| v2: + Search grounding (5k/mo included on paid) | ~$0–5 extra |
| Desktop GPU / quality jump | $0 (Ollama) → optional |

Ask your family plan or take one freelance design gig to cover v1.5 forever — the gig itself is also sales practice.
