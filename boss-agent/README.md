# BOSS v1 — Setup & Run

Working skeleton of your growth agent. Everything local. The only key you need to start is one
LLM API key (Gemini free tier / Groq / OpenRouter / NVIDIA — switchable in `.env`).

## 1. Install (10 min)

```bash
cd boss-agent
python -m venv .venv
.venv\Scripts\activate        # Windows  (source .venv/bin/activate on mac/linux)
pip install -r requirements.txt
copy .env.example .env        # then edit .env → add your key
```

Get a **Gemini key** (recommended, free): https://aistudio.google.com/api-keys
(Groq: console.groq.com · OpenRouter: openrouter.ai/keys · NVIDIA: build.nvidia.com)

## 2. Google Cloud OAuth (20 min, one-time)

1. New project at https://console.cloud.google.com → name it `boss-agent`.
2. **APIs & Services → Library** → enable **Gmail API** and **Google Calendar API**.
3. **Google Auth platform → Branding**: app name BOSS, your email. Audience: *External*.
   Add **Data access** scopes: `gmail.readonly`, `calendar.readonly`, then add yourself
   under **Test users**.

   ⚠️ Two honest notes from Google's docs:
   - In **Testing** mode your refresh token dies every 7 days → you re-login weekly.
   - To avoid that, flip the app to **In production**. Google will show an "unverified app"
     warning (because the Gmail scope is *restricted*); for a personal desktop app used only
     by you, click **Advanced → Go to BOSS (unsafe)** and continue. Token then stays alive.
   - If you later let the agent WRITE events/emails, create a **new** OAuth client and tick
     "**Use this client for an AI-powered agent**" (choice is permanent after creation).
4. **Credentials → Create credentials → OAuth client ID → Application type: Desktop app**.
   Download the JSON → save it as `credentials.json` inside the `boss-agent/` folder.

## 3. First run

```bash
python cli.py sync       # browser opens once → allow → done forever
python cli.py problem "3 paid design clients in 30 days"
python cli.py morning    # your brief of the day + DRILL's orders
python cli.py rep design 1
python cli.py blocks 4 3
streamlit run dashboard.py
```

## 4. What each file is

| File | Role |
|---|---|
| `config.py` | provider switch (gemini/groq/openrouter/nvidia) + paths |
| `brain.py` | one model, five masks; context builder (KPIs + journal extract) |
| `personas/*.md` | the five advisors' system prompts (edit freely — they're yours) |
| `db.py` | SQLite memory: profile kv, daily blocks, reps, revenue, journal, email facts |
| `kpi.py` | streak, week execution %, reps math (the truth tables) |
| `sync.py` | Gmail + Calendar OAuth pull → local facts (read-only scopes) |
| `cli.py` | terminal commands (morning brief, logging, ask, review) |
| `dashboard.py` | Streamlit UI: Today / Chat / KPIs / Journal |

## 5. Safety rails (read once)

- `.env`, `tokens/`, `credentials.json`, `boss.db` are git-ignored. Never commit them.
- Scopes are read-only. The agent can see, not touch, your inbox/calendar.
- Journal stays in SQLite on your disk; the MIRROR prompt receives ≤600 chars of it.
- Free-tier LLM calls may be used to train the provider's models → keep journals short
  in local text, or enable paid billing (~$5–15/mo) for training opt-out.

## 6. When v1 works, upgrade in this order

flask→ APScheduler morning/evening auto-runs → calendar WRITE (agent books your blocks) →
Mem0 or sqlite-vec long-term memory → Search-grounded weekly AI-news digest → encrypt DB.
