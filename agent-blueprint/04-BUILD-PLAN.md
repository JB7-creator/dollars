# Build Plan — from zero to running agent (weekend, ~$0)

Stack: **Python 3.10+ · Gemini CLI/SDK (free tier) · Gmail + Calendar APIs (read-only v1) ·
SQLite · Streamlit**. Everything local on your laptop. No cloud bills.

## Repo layout

```
boss-agent/
├── .env                  # GEMINI_API_KEY=...           (NEVER commit)
├── .gitignore            # .env, *.db, token.json, journal/, backups/
├── requirements.txt      # google-genai, google-api-python-client, google-auth-oauthlib,
│                         # streamlit, plotly, python-dotenv, apscheduler(optional)
├── agent/
│   ├── brain.py          # one Gemini client + persona loader
│   ├── personas/         # the 5 prompts from 02-PERSONAS.md as .md files
│   ├── tools/
│   │   ├── gmail_sync.py # OAuth → pull last 50 mails → email_facts table
│   │   ├── calendar_sync.py # OAuth → last 7d + next 7d events → blocks table
│   │   └── kpi.py        # streak, execution %, reps, revenue math
│   ├── memory/
│   │   └── db.py         # SQLite: profile, daily_log, weekly_report, journal, facts
│   └── jobs/
│       ├── morning.py    # 07:00 plan + email digest + one-problem banner
│       ├── evening.py    # rep logging + score + tomorrow plan
│       └── news.py       # RSS digest of AI-lab news (30 min, weekly)
└── dashboard.py          # Streamlit: Today / Plan / Chat / KPIs / Journal pages
```

## Feature order (build in this exact sequence, each is shippable alone)

1. **Day 1, morning — Bedrock.** venv, .env key from AI Studio, `brain.py` that loads a
   persona .md + context dict and answers. Test: ask MIRROR "I skipped today" with fake data.
2. **Day 1, evening — Calendar sync.** Cloud project → enable Calendar API → OAuth desktop
   client (tick the *AI-powered agent* box ONLY if v1 will write events; otherwise skip) →
   pull events → `blocks` table. Log a week of real blocks.
3. **Day 2, morning — Gmail sync.** Gmail API (scopes `gmail.readonly`), quickstart code as
   base → summarize into `email_facts` (from/subject/needs-action).
4. **Day 2, afternoon — KPIs + logging.** CLI command `boss log rep design 1` etc. Streak +
   execution % computed. Evening job outputs the scorecard.
5. **Day 2, night — Dashboard v0.** Streamlit pages: Today (banner + blocks + digest),
   Chat (persona picker), KPIs (streak, hours, reps, revenue charts).
6. **Later upgrades:** journal + MIRROR review page → Mem0/sqlite-vec learning → calendar
   write (agent books your deep blocks) → grounding search for news (needs paid tier) →
   encrypt DB → Ollama for journal privacy.

## The morning context payload (what every advisor receives)

```
Today: 2026-11-07 | streak 12 | week execution 71% | reps 38/week
One problem: "first 3 paid design clients" | next block: 90min portfolio
Calendar gaps: 14:00–16:00, 19:00–21:00
Email: 2 action-needed (client reply, campus form deadline Fri)
Pending fear rep: post design #12 publicly (6 days overdue)
```

Small, staleness-free, and free on the free tier.

## Security checklist before first run
- [ ] `.env` in `.gitignore`; key never pasted in chat/code
- [ ] `token.json` + `*.db` + `journal/` ignored
- [ ] Read-only scopes only, until you trust yourself and the code
- [ ] Free tier = your data may train models → don't send full journals; send distilled facts
      (or flip on paid billing ~$5–15/mo to stop training use)

## Success criteria for v1 (do not gold-plate):
One command (`streamlit run dashboard.py`) shows today's plan, your streak, your inbox actions,
and any advisor answers you on that data. Everything else is Phase 2.
