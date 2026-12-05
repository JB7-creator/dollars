"""BOSS CLI - the whole agent from your terminal.

  python cli.py sync                          # pull calendar + email into local DB
  python cli.py problem "3 paid design clients in 30 days"
  python cli.py morning                       # today's brief + one problem + inbox actions
  python cli.py rep design 2                  # design|pitch|code|content|exposure
  python cli.py blocks 4 3                    # planned blocks, executed blocks today
  python cli.py revenue 25 "logo for cafe"
  python cli.py journal "what I'm afraid people will say"
  python cli.py ask mirror "I skipped 3 days"
  python cli.py askall "Is my plan realistic?"   # all 5 advisors, same facts
  python cli.py kpi
  python cli.py review                        # MIRROR scores the week from data
"""
import argparse
import sys
from datetime import date, timedelta

import brain
import db
import kpi
import sync

TRACKS = ["design", "pitch", "code", "content", "exposure"]


def cmd_sync(_):
    events, emails = sync.sync_all()
    print(f"[sync] cached {events} calendar events | {emails} emails")


def cmd_problem(args):
    db.set_kv("one_problem", " ".join(args.text))
    print(f"[board] ONE PROBLEM set (old problems are dead): "
          f"{db.get_kv('one_problem')}")


def _extra_today_context():
    if not db.get_kv("last_sync"):
        try:
            sync.sync_all()
        except Exception:
            return ""
    try:
        events = sync.get_events(days_ahead=1, days_back=1)
        return "Today calendar:\n" + sync.format_events(events)
    except Exception:
        return ""


def cmd_morning(_):
    w = kpi.week_summary()
    print("=" * 64)
    print(f"BOSS MORNING - {date.today().isoformat()}")
    print(f"streak {w['streak']}d | week exec {w['week_execution_pct']}% "
          f"({w['executed_blocks']}/{w['planned_blocks']}) | reps {w['reps_by_track']} "
          f"| revenue ${w['revenue_total']:.0f}")
    print(f"ONE PROBLEM: {db.get_kv('one_problem', 'NOT SET - set one now (cli.py problem).')}")
    print("-" * 64)
    lo, hi = date.today().isoformat(), (date.today() + timedelta(days=1)).isoformat()
    try:
        today = [e for e in sync.get_events(days_ahead=1, days_back=1)
                 if lo <= e["start"][:10] and e["start"][:10] < hi]
        print("CALENDAR TODAY:\n" + sync.format_events(today))
    except Exception:
        print("CALENDAR: not connected yet - finish README step 2 (Google OAuth), then "
              "`python cli.py sync`. Logging still works without it.")
    print("-" * 64)
    acts = db.email_actions()
    if acts:
        print("INBOX ACTIONS:")
        for a in acts:
            print(f" - {a['sender'][:38]} | {a['subject'][:58]}")
    else:
        print("INBOX: nothing queued (run `python cli.py sync` to refresh).")
    print("-" * 64)
    try:
        print("DRILL SAYS:\n" + brain.ask(
            "drill", "Morning check-in. Read the live context. Give me: TODAY (1 line), "
            "THIS WEEK (1 line), PRICE OF SKIPPING (1 line)."))
    except Exception as e:
        print(f"[brain offline: {e}]")


def cmd_rep(args):
    if args.track not in TRACKS:
        sys.exit(f"track must be one of {TRACKS}")
    db.add_rep(args.track, args.count)
    print(f"[logged] +{args.count} {args.track} rep(s) - streak fuel in the tank.")


def cmd_blocks(args):
    db.log_day(args.planned, args.done)
    pct = 100 * min(1, args.done / max(args.planned, 1))
    print(f"[logged] planned {args.planned} executed {args.done} - day exec {pct:.0f}%")
    if pct >= 60:
        print("Day counts. Streak logic sees this as a kept day.")
    else:
        print("Under 60%. The day does NOT count. Evening is still open - one more block?")


def cmd_revenue(args):
    db.add_revenue(args.amount, " ".join(args.note) if args.note else "")
    print(f"[logged] ${args.amount} revenue | total now ${db.total_revenue():.0f}")


def cmd_journal(args):
    db.add_journal(" ".join(args.text))
    print("[journal] saved locally. Send to MIRROR via ask with your own words.")


def cmd_ask(args):
    if args.persona not in brain.PERSONAS:
        sys.exit(f"persona must be one of {list(brain.PERSONAS)}")
    msg = " ".join(args.text)
    answer = brain.ask(args.persona, msg, _extra_today_context())
    print(f"[{args.persona}] (brain: {brain.last_provider()})\n{answer}")


def cmd_askall(args):
    answers = brain.ask_all(" ".join(args.text), _extra_today_context())
    for p, a in answers.items():
        print(f"\n===== {p.upper()} =====\n{a}")


def cmd_kpi(_):
    for k, v in kpi.week_summary().items():
        print(f"{k}: {v}")
    for r in reversed(db.recent_days(7)):
        print(f"{r['d']}  planned {r['planned']}  done {r['executed']}  "
              f"{100 * kpi.execution_rate(r):.0f}%")


def cmd_review(_):
    extra = "Week data: " + kpi.summary_text() + " Days: " + ";".join(
        f"{r['d']} {r['executed']}/{r['planned']}" for r in db.recent_days(7))
    print(brain.ask("mirror", "Weekly review on this data. No excuses, no comfort. "
                    "1) What did the numbers prove about this week? "
                    "2) What is the ONE system fix for next week (a change of structure, "
                    "not a promise)? 3) One exposure rep to schedule.", extra))


ONBOARD_QUESTIONS = [
    ("name", "Your name?"),
    ("place", "Age + where you're from (the real answer)?"),
    ("story", "Your story in up to 3 sentences - how you got here."),
    ("skills_now", "Skills you have NOW (honest, count-able)?"),
    ("skills_target", "Skills you want at top-1% level?"),
    ("fear", "Fears you own (what will people say about you)?"),
    ("hours", "Honestly usable hours per week?"),
    ("why", "Why this 12-month goal - the real reason, not the resume version."),
    ("rolemodels", "Role models whose methods you want to run (e.g. Hormozi, Leila, Codie)?"),
]


def cmd_onboarding(_):
    print("[onboarding] The agent builds your identity profile. Answer straight; "
          "it becomes WHO YOU ARE in every advisor's memory.")
    prof = {}
    for key, question in ONBOARD_QUESTIONS:
        ans = input(f"  {question}\n  > ").strip()
        prof[key] = ans
    db.save_profile(prof)
    db.remember("identity", f"name={prof.get('name')}, {prof.get('place')}")
    db.remember("goal", prof["why"][:200])
    db.remember("fear", prof.get("fear", "")[:200])
    print("\n[onboarding] Profile saved. Every advisor now starts from who you are.")
    print("[learn] Ask the memory to describe you back:")
    try:
        print(brain.describe_self())
    except Exception as e:
        print(f"(describe failed: {e})")


def cmd_profile(args):
    """`profile` prints JSON (the web store parses it); `profile --json '{...}'` writes it."""
    import json
    if getattr(args, "json", None):
        try:
            patch = json.loads(args.json)
        except Exception as e:
            print(json.dumps({"error": f"bad json: {e}"}))
            return
        if not isinstance(patch, dict):
            print(json.dumps({"error": "profile patch must be an object"}))
            return
        current = db.load_profile()
        current.update({k: str(v) for k, v in patch.items()})
        db.save_profile(current)
        print(json.dumps(current, ensure_ascii=False))
        return
    prof = db.load_profile()
    if args.describe:
        try:
            print(brain.describe_self())
        except Exception as e:
            print(f"(describe failed: {e})")
        return
    print(json.dumps(prof, ensure_ascii=False))


def cmd_remember(args):
    kind = args.kind if args.kind in ("identity", "fear", "goal", "skill", "value",
                                      "situation", "preference", "pattern") else "situation"
    db.remember(kind, " ".join(args.text))
    print(f"[memory] saved as ({kind}). All advisors see it from the next call onward.")


def cmd_state(_):
    """One JSON snapshot for the web UI (dashboard reads this instead of touching SQLite)."""
    import json
    import pipeline
    plan = db.get_plan("morning")
    evening = db.get_plan("evening")
    state = {
        "kpi": kpi.week_summary(),
        "pipeline": pipeline.status(),
        "profile": db.load_profile(),
        "memories": [dict(m) for m in db.all_memories(25)],
        "turns": [dict(t) for t in db.recent_turns(12)],
        "transcript_count": db.transcript_count(),
        "one_problem": db.get_kv("one_problem", ""),
        "morning_plan": plan["text"] if plan else "",
        "evening_card": evening["text"] if evening else "",
        "health": brain.health(),
        "chat_summary": db.load_chat_summary(),
        "journal": [dict(j) for j in db.last_journal(3)],
        "daily": [dict(r) for r in db.recent_days(35)],
        "week_plan": (db.get_plan("week") or {}).get("text", ""),
    }
    print("__BOSS_STATE__" + json.dumps(state, ensure_ascii=False, default=str))


def cmd_log_turn(args):
    """Store a chat turn produced by the web app so the Python memory layer sees it."""
    db.log_turn(args.persona, args.user, args.reply, learned=0, kind="web")
    learned = db.kv_count_recent_turns() if hasattr(db, "kv_count_recent_turns") else 0
    print("ok")


def cmd_memories(_):
    import json
    print(json.dumps([dict(m) for m in db.all_memories(80)], ensure_ascii=False))


def cmd_search(args):
    import json
    print(json.dumps([dict(r) for r in db.search_transcripts(args.text)], ensure_ascii=False))


def cmd_plan_get(args):
    import json
    plan = db.get_plan(args.kind)
    print(json.dumps({"text": plan["text"], "d": plan["d"]} if plan else {"text": "", "d": ""},
                     ensure_ascii=False))


def cmd_plan(args):
    db.save_plan(args.kind, " ".join(args.text))
    print("[plan] saved")


def cmd_log_day(args):
    db.log_day(args.planned, args.executed, note=" ".join(args.text or []))
    print("[day] logged")


def cmd_mistake(args):
    """Log a mistake/relapse so the board can actively prevent you from repeating it."""
    text = " ".join(args.text)
    db.add_memory("mistake", text)
    print(f"[MISTAKE LOGGED] '{text}'")
    print("Locked into memory. The Board will actively interrupt you if you repeat this excuse.")


def cmd_scenario(args):
    """Deploy any mentor's skills onto a real-life scenario."""
    advisor = args.advisor.lower()
    if advisor not in brain.PERSONAS:
        print(f"Unknown advisor '{advisor}'. Choose from: {list(brain.PERSONAS.keys())}")
        return
    scenario_text = " ".join(args.text)
    prompt = (
        f"[SCENARIO WAR ROOM SOLVER]\n"
        f"USER'S REAL-LIFE SCENARIO:\n\"{scenario_text}\"\n\n"
        f"FORMAT YOUR RESPONSE IN SIMPLE, PLAIN, PUNCHY ENGLISH:\n"
        f"1. THE 1% TRUTH: What the 99% average crowd does wrong in this scenario vs what the elite 1% do.\n"
        f"2. YOUR EXACT SCRIPT / BEHAVIOR: Word-for-word what to say or exact physical actions/posture.\n"
        f"3. TODAY'S 3-STEP SPEED EXECUTION: Step 1, Step 2, Step 3."
    )
    print("=" * 64)
    print(f"SCENARIO WAR ROOM: {advisor.upper()} DEPLOYED")
    print(f"Scenario: {scenario_text}")
    print("=" * 64)
    print(brain.ask(advisor, prompt))


def cmd_speed(args):
    """Shortest speed to outcome for any goal or skill."""
    goal_text = " ".join(args.text)
    prompt = (
        f"Give me the SHORTEST SPEED TO OUTCOME for this goal: '{goal_text}'.\n"
        f"Cut out 80% of textbook fluff. Use simple, everyday English.\n"
        f"Give me 3 direct action steps I can take today to get proof of work."
    )
    print("=" * 64)
    print("SPEED-TO-OUTCOME ENGINE (Steve Jobs & Velocity)")
    print(f"Goal: {goal_text}")
    print("=" * 64)
    print(brain.ask("strategist", prompt))


def cmd_ask_json(args):
    """Machine-readable answer for the web app (one brain, one memory, no duplicated logic)."""
    import json
    if args.persona not in brain.PERSONAS:
        print(json.dumps({"error": f"unknown persona {args.persona}"}))
        return
    msg = " ".join(args.text)
    try:
        answer = brain.ask(args.persona, msg, args.context or "")
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        return
    print("__BOSS_JSON__" + json.dumps({"answer": answer, "brain": brain.last_provider(),
                                         "persona": args.persona}, ensure_ascii=False))


def cmd_pipeline(args):
    import pipeline
    stage = args.stage or "morning"
    if stage == "morning":
        out = pipeline.run_morning()
    elif stage == "evening":
        out = pipeline.run_evening()
    else:
        out = pipeline.run(stage)
    for item in out:
        print(str(item)[:600])



def main():
    # Windows consoles default to cp1252: model replies with -/… crash on print.
    import sys
    for stream in (sys.stdout, sys.stderr):
        if stream and stream.encoding and stream.encoding.lower() not in ("utf-8", "utf8"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass
    p = argparse.ArgumentParser(prog="boss")
    sp = p.add_subparsers(dest="cmd", required=True)
    sp.add_parser("sync").set_defaults(fn=cmd_sync)
    q = sp.add_parser("problem"); q.add_argument("text", nargs="+"); q.set_defaults(fn=cmd_problem)
    sp.add_parser("morning").set_defaults(fn=cmd_morning)
    r = sp.add_parser("rep"); r.add_argument("track"); r.add_argument("count", type=int, nargs="?",
                                                                 default=1)
    r.set_defaults(fn=cmd_rep)
    b = sp.add_parser("blocks"); b.add_argument("planned", type=int)
    b.add_argument("done", type=int); b.set_defaults(fn=cmd_blocks)
    v = sp.add_parser("revenue"); v.add_argument("amount", type=float)
    v.add_argument("note", nargs="*"); v.set_defaults(fn=cmd_revenue)
    j = sp.add_parser("journal"); j.add_argument("text", nargs="+"); j.set_defaults(fn=cmd_journal)
    a = sp.add_parser("ask"); a.add_argument("persona"); a.add_argument("text", nargs="+")
    a.set_defaults(fn=cmd_ask)
    aa = sp.add_parser("askall"); aa.add_argument("text", nargs="+"); aa.set_defaults(fn=cmd_askall)
    sp.add_parser("kpi").set_defaults(fn=cmd_kpi)
    rv = sp.add_parser("review"); rv.set_defaults(fn=cmd_review)
    sp.add_parser("onboarding").set_defaults(fn=cmd_onboarding)
    pr = sp.add_parser("profile"); pr.add_argument("--describe", action="store_true")
    pr.add_argument("--json", default=None)
    pr.set_defaults(fn=cmd_profile)
    rm = sp.add_parser("remember"); rm.add_argument("kind", nargs="?", default="situation")
    rm.add_argument("text", nargs="+"); rm.set_defaults(fn=cmd_remember)
    sp.add_parser("memories").set_defaults(fn=cmd_memories)
    s = sp.add_parser("search"); s.add_argument("text", nargs="+"); s.set_defaults(fn=cmd_search)
    pg = sp.add_parser("plan-get"); pg.add_argument("kind"); pg.set_defaults(fn=cmd_plan_get)
    ps = sp.add_parser("plan"); ps.add_argument("kind"); ps.add_argument("text", nargs="+")
    ps.set_defaults(fn=cmd_plan)
    ld = sp.add_parser("log"); ld.add_argument("planned", type=int)
    ld.add_argument("executed", type=int); ld.add_argument("text", nargs="*")
    ld.set_defaults(fn=cmd_log_day)
    sp.add_parser("state").set_defaults(fn=cmd_state)
    lt = sp.add_parser("log-turn"); lt.add_argument("--persona", default="board")
    lt.add_argument("--user", required=True); lt.add_argument("--reply", required=True)
    lt.set_defaults(fn=cmd_log_turn)
    pl = sp.add_parser("pipeline"); pl.add_argument("stage", nargs="?",
                                                    choices=["morning", "evening", "week",
                                                             "sync", "plan", "review", "reps"])
    pl.set_defaults(fn=cmd_pipeline)
    aj = sp.add_parser("ask-json"); aj.add_argument("persona")
    aj.add_argument("text", nargs="+"); aj.add_argument("--context", default="")
    aj.set_defaults(fn=cmd_ask_json)
    sc = sp.add_parser("scenario"); sc.add_argument("advisor")
    sc.add_argument("text", nargs="+"); sc.set_defaults(fn=cmd_scenario)
    spd = sp.add_parser("speed"); spd.add_argument("text", nargs="+")
    spd.set_defaults(fn=cmd_speed)
    mst = sp.add_parser("mistake"); mst.add_argument("text", nargs="+")
    mst.set_defaults(fn=cmd_mistake)
    args = p.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
