"""KPI math: streak, execution %, weekly reps. Numbers beat vibes."""
import db
from datetime import date, timedelta

EXECUTION_BAR = 0.60  # a day "counts" when >=60% of planned blocks happened


def execution_rate(day):
    if not day or not day["planned"]:
        return 0.0
    return min(1.0, day["executed"] / max(day["planned"], 1))


def streak():
    """Consecutive 'counting' days ending today or yesterday. Today in progress doesn't break it."""
    days = {r["d"]: r for r in db.recent_days(365)}
    d = date.today()
    if d.isoformat() not in days or execution_rate(days[d.isoformat()]) < EXECUTION_BAR:
        d -= timedelta(days=1)  # today not logged (or under bar) -> streak continues from yesterday
    s = 0
    while d.isoformat() in days and execution_rate(days[d.isoformat()]) >= EXECUTION_BAR:
        s += 1
        d -= timedelta(days=1)
    return s


def week_summary():
    total_plan = total_done = 0
    best, worst = 0.0, 1.0
    for i in range(7):
        d = (date.today() - timedelta(days=i)).isoformat()
        recs = [r for r in db.recent_days(8) if r["d"] == d]
        if recs:
            er = execution_rate(recs[0])
            total_plan += recs[0]["planned"]
            total_done += recs[0]["executed"]
            best, worst = max(best, er), min(worst, er)
    start = (date.today() - timedelta(days=6)).isoformat()
    reps = db.reps_between(start, date.today().isoformat())
    return {
        "week_execution_pct": round(100 * total_done / max(total_plan, 1)),
        "planned_blocks": total_plan,
        "executed_blocks": total_done,
        "reps_by_track": reps,
        "reps_total": sum(reps.values()),
        "revenue_total": db.total_revenue(),
        "streak": streak(),
    }


def summary_text():
    w = week_summary()
    one_problem = db.get_kv("one_problem", "NOT SET — run `python cli.py problem \"...\"`")
    journal_hint = "yes" if db.last_journal(1) else "no"
    return (
        f"streak_days={w['streak']}, week_execution={w['week_execution_pct']}%, "
        f"blocks_executed={w['executed_blocks']}/{w['planned_blocks']}, "
        f"reps_shipped={w['reps_by_track']}, revenue_total=${w['revenue_total']:.0f}, "
        f"one_problem='{one_problem}', journal_backed={journal_hint}"
    )
