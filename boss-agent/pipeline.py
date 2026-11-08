"""The pipeline: SYNC -> PLAN -> REPS -> REVIEW -> MEMORY.

Each stage is a function with a gate (a verifiable artifact in the DB). The dashboard renders
the stages, the CLI runs them, and Windows Task Scheduler can run them unattended.
"""
import json
from datetime import date, datetime, timedelta

import brain
import db
import kpi
import sync

STAGES = [
    ("sync",    "SYNC",    "calendar + inbox pulled"),
    ("plan",    "PLAN",    "DRILL wrote today's brief"),
    ("reps",    "REPS",    "reps logged (your job)"),
    ("review",  "REVIEW",  "MIRROR scored the day"),
    ("memory",  "MEMORY",  "facts extracted about you"),
    ("week",    "WEEK",    "multi-advisor weekly review"),
]


def _stamp():
    return datetime.now().isoformat(timespec="minutes")


def _state():
    raw = db.get_kv("pipeline_state", "{}")
    try:
        return json.loads(raw)
    except Exception:
        return {}


def _save_state(st):
    db.set_kv("pipeline_state", json.dumps(st))


def mark(stage, ok, note=""):
    st = _state()
    st[stage] = {"ok": bool(ok), "at": _stamp(), "note": str(note)[:200]}
    _save_state(st)
    return st


# ---------------- stages ----------------
def stage_sync():
    try:
        ev, mail = sync.sync_all()
        mark("sync", True, f"{ev} events, {mail} emails")
        return f"synced {ev} events / {mail} emails"
    except Exception as e:
        mark("sync", False, f"{type(e).__name__} (connect Google OAuth first)")
        return f"sync unavailable: {type(e).__name__}"


def stage_plan():
    try:
        plan = brain.ask(
            "drill",
            "Write today's brief in under 12 lines: TODAY (2 lines), THIS WEEK (3 lines), "
            "PRICE OF SKIPPING (1 line). Use my KPI numbers, my ONE problem, and my memory. "
            "No preamble.",
            extra_context=db.get_kv("one_problem", ""))
        db.save_plan("morning", plan)
        mark("plan", True, "brief cached")
        return plan
    except Exception as e:
        mark("plan", False, f"{type(e).__name__}")
        return f"plan failed: {type(e).__name__}"


def stage_reps():
    """Gate is human: reps must exist today. We only report + record."""
    start = date.today().isoformat()
    reps = db.reps_between(start, start)
    total = sum(reps.values())
    mark("reps", total > 0, f"{total} reps today {reps}")
    return reps


def stage_review():
    day = date.today().isoformat()
    rec = [r for r in db.recent_days(2) if r["d"] == day]
    extra = (f"Today: planned {rec[0]['planned']} blocks, executed {rec[0]['executed']} "
             f"({100 * kpi.execution_rate(rec[0]):.0f}%)" if rec else
             "No blocks logged today yet.")
    try:
        card = brain.ask(
            "mirror",
            "Score today from these numbers. Be brutal but precise. End with: FIX (one system "
            "change for tomorrow) and EXPOSURE (one rep to schedule).",
            extra_context=extra)
        db.save_plan("evening", card)
        mark("review", True, "scorecard cached")
        return card
    except Exception as e:
        mark("review", False, f"{type(e).__name__}")
        return f"review failed: {type(e).__name__}"


def stage_memory():
    mems = db.all_memories(50)
    mark("memory", len(mems) > 0, f"{len(mems)} durable facts")
    return len(mems)


def stage_week():
    try:
        answers = brain.ask_all(
            "Weekly review question: what single action most moves my 12-month goal this week? "
            "Answer in max 6 lines each, no preamble.")
        text = "\n\n".join(f"=== {p.upper()} ===\n{a}" for p, a in answers.items())
        db.save_plan("week", text)
        mark("week", True, "weekly review cached")
        return text
    except Exception as e:
        mark("week", False, f"week review failed: {type(e).__name__}")
        return f"week review failed: {type(e).__name__}"


RUNNERS = {"sync": stage_sync, "plan": stage_plan, "reps": stage_reps,
           "review": stage_review, "memory": stage_memory, "week": stage_week}


def run(stage):
    return RUNNERS[stage]()


def run_morning():
    return [stage_sync(), stage_plan()]


def run_evening():
    return [stage_reps(), stage_review()]


def status():
    """Everything the dashboard needs to draw the pipeline strip."""
    st = _state()
    today = date.today().isoformat()
    reps = db.reps_between(today, today)
    rows = []
    for key, label, desc in STAGES:
        info = st.get(key, {})
        if key == "reps":
            ok = sum(reps.values()) > 0
            note = f"{sum(reps.values())} reps today {reps if reps else ''}"
        else:
            ok = bool(info.get("ok"))
            note = info.get("note", desc)
        rows.append({"key": key, "label": label, "ok": ok, "at": info.get("at", ""),
                     "note": note, "desc": desc})
    return {"stages": rows, "health": brain.health(), "reps_today": reps,
            "last_sync": db.get_kv("last_sync", "never")}
