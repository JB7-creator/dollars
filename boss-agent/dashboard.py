"""BOSS command center — streamlit run dashboard.py

Pages: Command | Pipeline | KPIs | Chat | Memory | Journal
Design system + component library live in theme.py / viz.py.
"""
from datetime import date, timedelta

import streamlit as st

import brain
import config
import db
import kpi
import pipeline
import sync
import theme
import viz

st.set_page_config(page_title="BOSS", page_icon="🔥", layout="wide")
st.markdown(f"<style>{theme.CSS}</style>", unsafe_allow_html=True)

PERSONA_LABELS = {
    "board": "BOARD — Chief of Staff (full protocol)",
    "drill": "DRILL — Hormozi + Leila lens",
    "scaler": "SCALER — Codie Sanchez lens",
    "strategist": "STRATEGIST — Musk lens",
    "engineer": "ENGINEER — Karpathy / Wang lens",
    "mirror": "MIRROR — brutal honesty",
    "cultivator": "CULTIVATOR — environment & people",
    "askall": "ALL advisors (same question, seven lenses)",
}


def greeting():
    h = date.today().hour
    part = "morning" if h < 12 else ("afternoon" if h < 18 else "night")
    prof = db.load_profile()
    name = prof.get("name", "").strip() or "builder"
    return f"{part.capitalize()}, {name}."


def ring_row():
    w = kpi.week_summary()
    c = st.columns(4)
    with c[0]:
        st.markdown(viz.ring(w["streak"] * 5, "STREAK (days)",
                             f'{w["streak"]} days kept - 60% of planned blocks done'), unsafe_allow_html=True)
    with c[1]:
        st.markdown(viz.ring(w["week_execution_pct"], "WEEK EXECUTION",
                             "North Star: planned blocks actually executed"), unsafe_allow_html=True)
    with c[2]:
        reps = w["reps_by_track"]
        st.markdown(viz.cards([("REPS / WEEK", str(w["reps_total"]),
                                ", ".join(f"{k}:{v}" for k, v in reps.items()) or "none logged",
                                False)]), unsafe_allow_html=True)
    with c[3]:
        st.markdown(viz.cards([("REVENUE", f'${w["revenue_total"]:.0f}',
                                "paid outcomes, not applause", True)]), unsafe_allow_html=True)


def hero_block():
    problem = db.get_kv("one_problem")
    sub = "One problem at a time. Everything else is noise until this one moves."
    st.markdown(viz.hero(problem, "THE ONE PROBLEM", sub), unsafe_allow_html=True)
    with st.expander("Change the one problem"):
        val = st.text_input("This week's one problem", value=problem or "",
                            label_visibility="collapsed")
        if st.button("Set it") and val.strip():
            db.set_kv("one_problem", val.strip())
            db.remember("goal", val.strip()[:200])
            st.rerun()


# ---------------------------------------------------------------- Command
def page_command():
    st.markdown(f"### {greeting()}")
    hero_block()
    ring_row()
    st.markdown(viz.pipeline_strip(pipeline.status()["stages"]), unsafe_allow_html=True)
    left, right = st.columns([3, 2])
    with left:
        st.markdown("**TODAY'S BRIEF**")
        plan = db.get_plan("morning")
        st.markdown(viz.brief(plan["text"] if plan else ""), unsafe_allow_html=True)
        st.markdown("**CALENDAR**")
        try:
            lo, hi = date.today().isoformat(), (date.today() + timedelta(days=1)).isoformat()
            evs = [e for e in sync.get_events(days_ahead=1, days_back=1)
                   if lo <= e["start"][:10] < hi]
            st.markdown(viz.timeline(evs), unsafe_allow_html=True)
        except Exception:
            st.markdown(viz.timeline([]), unsafe_allow_html=True)
    with right:
        st.markdown("**INBOX ACTIONS**")
        acts = db.email_actions()
        if acts:
            for i, a in enumerate(acts):
                st.checkbox(f"{a['subject'][:52]} - {a['sender'][:26]}",
                            key=f"mail_{i}_{a['subject'][:16]}")
        else:
            st.caption("Nothing queued (sync not connected yet, or inbox clear).")
        st.markdown("**LOG REPS**")
        cols = st.columns(5)
        tracks = [("design", "OK design"), ("pitch", "PITCH"), ("code", "CODE"),
                  ("content", "POST"), ("exposure", "EXPOSE")]
        for col, (track, label) in zip(cols, tracks):
            if col.button(label, width="stretch"):
                db.add_rep(track)
                st.rerun()
        st.markdown("**CLOSE THE DAY**")
        p1, p2 = st.columns(2)
        planned = p1.number_input("blocks planned", 0, 12, 0)
        done = p2.number_input("blocks executed", 0, 12, 0)
        if st.button("Save day", type="primary", width="stretch"):
            db.log_day(planned, done)
            st.rerun()


# ---------------------------------------------------------------- Pipeline
def page_pipeline():
    st.markdown("### Pipeline")
    st.caption("SYNC -> PLAN -> REPS -> REVIEW -> MEMORY. Each stage has a verifiable gate.")
    st.markdown(viz.pipeline_strip(pipeline.status()["stages"]), unsafe_allow_html=True)
    b = st.columns(4)
    if b[0].button("Run SYNC", width="stretch"):
        st.write(pipeline.stage_sync()); st.rerun()
    if b[1].button("Run PLAN", width="stretch"):
        st.write(pipeline.stage_plan()); st.rerun()
    if b[2].button("Run REVIEW", width="stretch"):
        st.write(pipeline.stage_review()); st.rerun()
    if b[3].button("Run WEEKLY BOARD", width="stretch"):
        st.write(pipeline.stage_week()); st.rerun()
    l, r = st.columns([3, 2])
    with l:
        st.markdown("**LATEST MORNING BRIEF**")
        plan = db.get_plan("morning")
        st.markdown(viz.brief(plan["text"] if plan else ""), unsafe_allow_html=True)
        st.markdown("**LATEST EVENING SCORECARD**")
        ev = db.get_plan("evening")
        st.markdown(viz.brief(ev["text"] if ev else "", "SCORECARD (MIRROR)"), unsafe_allow_html=True)
    with r:
        st.markdown("**BRAIN HEALTH**")
        st.markdown(viz.health_board(pipeline.status()["health"]), unsafe_allow_html=True)
        st.caption(f"last sync: {pipeline.status()['last_sync']}")
        st.markdown("**WEEKLY BOARD REVIEW**")
        wk = db.get_plan("week")
        if wk:
            st.markdown(viz.brief(wk["text"][:2500], "BOARD REVIEW"), unsafe_allow_html=True)


# ---------------------------------------------------------------- KPIs
def page_kpis():
    st.markdown("### KPIs")
    w = kpi.week_summary()
    st.markdown(viz.cards([
        ("STREAK", f'{w["streak"]}d', "consecutive kept days", False),
        ("EXECUTION", f'{w["week_execution_pct"]}%', f'{w["executed_blocks"]}/{w["planned_blocks"]} blocks', True),
        ("REPS", str(w["reps_total"]), ", ".join(f"{k}:{v}" for k, v in w["reps_by_track"].items()) or "none", False),
        ("REVENUE", f'${w["revenue_total"]:.0f}', "paid outcomes", False),
    ]), unsafe_allow_html=True)
    rows = db.recent_days(35)
    days = [(r["d"], 100 * kpi.execution_rate(r)) for r in rows]
    st.markdown("**LAST 5 WEEKS (execution %)**")
    st.markdown(viz.heatmap(days), unsafe_allow_html=True)
    c1, c2 = st.columns(2)
    with c1:
        st.markdown("**REPS BY TRACK (30 days)**")
        reps = db.reps_between((date.today() - timedelta(days=30)).isoformat(),
                               date.today().isoformat())
        if sum(reps.values()):
            st.bar_chart(reps)
        else:
            st.caption("no reps logged yet")
    with c2:
        st.markdown("**EXECUTION TREND**")
        vals = [100 * kpi.execution_rate(r) for r in rows]
        st.markdown(viz.sparkline(vals), unsafe_allow_html=True)
    st.markdown("**DAILY LOG**")
    for r in reversed(db.recent_days(14)):
        st.write(f"{r['d']} - planned {r['planned']} - executed {r['executed']} "
                 f"- {100 * kpi.execution_rate(r):.0f}%")


# ---------------------------------------------------------------- Chat
def page_chat():
    st.markdown("### Advisors")
    persona = st.selectbox("Advisor", list(PERSONA_LABELS),
                           format_func=lambda p: PERSONA_LABELS[p])
    note = st.text_input("Extra context (optional)", "",
                         help="What happened today? What is tomorrow's agenda?")
    st.caption("Every answer names the method it runs, ends with one measurable next step, "
               "and every chat is recorded so the agent remembers it next session.")
    if "messages" not in st.session_state:
        st.session_state.messages = []
    for m in st.session_state.messages:
        with st.chat_message(m["role"]):
            st.markdown(m["text"])
            if m.get("badge"):
                st.caption(m["badge"])
    msg = st.chat_input("Ask the board...")
    if msg:
        st.session_state.messages.append({"role": "user", "text": msg})
        with st.chat_message("user"):
            st.markdown(msg)
        with st.chat_message("assistant"):
            with st.spinner("thinking..."):
                try:
                    if persona == "askall":
                        answers = brain.ask_all(msg, note)
                        text = "\n\n---\n\n".join(f"**{p.upper()}**\n{a}"
                                                 for p, a in answers.items())
                    else:
                        text = brain.ask(persona, msg, note)
                except Exception as e:
                    text = f"**Brain error:** {e}\n\nCheck .env (provider + key) and internet."
            st.markdown(text)
            via = brain.last_provider() or "brain"
            badge = f"`brain: {via}` - logged to transcript"
            st.caption(badge)
            st.session_state.messages.append({"role": "assistant", "text": text, "badge": badge})


# ---------------------------------------------------------------- Memory
def page_memory():
    st.markdown("### Identity & Memory")
    prof = db.load_profile()
    st.markdown("**IDENTITY PROFILE** (every advisor reads this before answering)")
    f1, f2, f3 = st.columns(3)
    name = f1.text_input("Name", prof.get("name", ""))
    place = f2.text_input("Age + where you're from", prof.get("place", ""))
    hours = f3.text_input("Usable hours/week", prof.get("hours", ""))
    story = st.text_area("Your story (how you got here)", prof.get("story", ""), height=70)
    s1, s2 = st.columns(2)
    now = s1.text_area("Skills NOW (count them)", prof.get("skills_now", ""), height=65)
    target = s2.text_area("Skills at top-1%", prof.get("skills_target", ""), height=65)
    f3c, w3c = st.columns(2)
    fear = f3c.text_area("Fears you own", prof.get("fear", ""), height=65)
    why = w3c.text_area("Why the 12-month goal - real reason", prof.get("why", ""), height=65)
    role = st.text_input("Role models whose methods you run", prof.get("rolemodels", ""))
    if st.button("Save profile", type="primary"):
        db.save_profile(dict(name=name, place=place, hours=hours, story=story,
                             skills_now=now, skills_target=target, fear=fear, why=why,
                             rolemodels=role))
        db.remember("identity", f"{name}, {place}")
        if fear:
            db.remember("fear", fear[:200])
        if why:
            db.remember("goal", why[:200])
        st.success("Saved. Every advisor now starts from who you are.")
        st.rerun()
    st.markdown("**HOW I DESCRIBE MYSELF**")
    if st.button("Generate identity sheet"):
        with st.spinner("writing..."):
            try:
                st.markdown(brain.describe_self())
            except Exception as e:
                st.error(f"Brain error: {e}")
    st.markdown("**MEMORY (durable facts)**")
    mems = db.all_memories(100)
    st.caption(f"{len(mems)} facts | {db.transcript_count()} chat turns recorded")
    for m in mems[:25]:
        st.markdown(viz.fact_card(m["kind"], m["text"]), unsafe_allow_html=True)
    st.markdown("**PAST CONVERSATIONS**")
    turns = db.recent_turns(8)
    for t in turns:
        st.caption(f'{t["ts"][:16]} - {t["persona"]}: {t["user_msg"][:110]}')
    q = st.text_input("Search past chats", "")
    if q.strip():
        for row in db.search_transcripts(q):
            st.markdown(viz.fact_card(row["persona"],
                                      f'{row["user_msg"][:160]} -> {row["reply"][:220]}'),
                        unsafe_allow_html=True)


# ---------------------------------------------------------------- Journal
def page_journal():
    st.markdown("### Journal")
    st.caption("Local only. Nobody reads this but you (and the advisor you send it to).")
    entry = st.text_area("Write it straight", height=220)
    c1, c2 = st.columns(2)
    if c1.button("Save entry", type="primary"):
        db.add_journal(entry)
        st.success("Saved locally.")
    if c2.button("Send to MIRROR"):
        if not entry.strip():
            st.warning("Nothing to review yet.")
            return
        with st.spinner("MIRROR reads..."):
            try:
                st.markdown(brain.ask(
                    "mirror",
                    "Review this journal entry against my live data. Be honest about what I am "
                    "avoiding. End with ONE exposure rep for this week.",
                    extra_context=entry[:600]))
            except Exception as e:
                st.error(f"Brain error: {e}")


PAGES = {"Command": page_command, "Pipeline": page_pipeline, "KPIs": page_kpis,
         "Chat": page_chat, "Memory": page_memory, "Journal": page_journal}

st.sidebar.title("BOSS")
st.sidebar.caption("command center")
try:
    provider = config.resolve_provider()
    st.sidebar.caption(f"brain: {provider['name']} / {provider['model']}")
except Exception as e:
    st.sidebar.error(f"Brain not configured: {e}")
PAGES[st.sidebar.radio("Page", list(PAGES))]()
