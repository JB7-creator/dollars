"""Visual component library — HTML/CSS widgets for the BOSS command center.

Every function returns an HTML string that dashboard.py injects with
st.markdown(..., unsafe_allow_html=True). Keep the markup semantic and the CSS in theme.py.
"""
from datetime import date, timedelta
from html import escape

GOLD = "#D4AF37"
GOLD_DEEP = "#B8912C"
NAVY = "#0A1F44"
BLACK = "#0B0B0C"
GREEN = "#1F7A4D"
RED = "#B3261E"
MUTED = "#6B6A66"


def _esc(s):
    return escape(str(s), quote=True)


def hero(problem, kicker="THE ONE PROBLEM", sub=""):
    return f"""<div class="boss-hero">
  <div class="kicker">{_esc(kicker)}</div>
  <h2>{_esc(problem) if problem else "No problem set - pick one, today."}</h2>
  <p class="sub">{_esc(sub)}</p>
</div>"""


def cards(items):
    """items = [(label, value, sub, dark?)] -> responsive grid of stat cards."""
    html = '<div class="boss-grid">'
    for label, value, sub, *rest in items:
        dark = rest and rest[0]
        html += (f'<div class="boss-card{" dark" if dark else ""}">'
                 f'<div class="label">{_esc(label)}</div>'
                 f'<div class="value">{_esc(value)}</div>'
                 f'<div class="sub">{_esc(sub)}</div></div>')
    return html + "</div>"


def ring(pct, label, note=""):
    pct = max(0, min(100, int(pct)))
    return f"""<div class="boss-ring">
  <div class="dial" style="background:conic-gradient({GOLD} {pct}%, #EFE9DA 0)">
    <span>{pct}%</span></div>
  <div class="meta"><div class="label">{_esc(label)}</div><div class="note">{_esc(note)}</div></div>
</div>"""


def heatmap(days):
    """days = [(date_str, execution_pct)] oldest first. Column-major grid, Mon-first labels."""
    by_day = {d: p for d, p in days}
    start = date.today() - timedelta(days=34)
    # align grid so the first column is a Monday
    while start.weekday() != 0:
        start -= timedelta(days=1)
    cells = []
    for week in range(6):
        for dow in range(7):
            d = (start + timedelta(days=week * 7 + dow)).isoformat()
            if d > date.today().isoformat():
                break
            pct = by_day.get(d)
            if pct is None:
                cls, title = "", f"{d}: no data"
            else:
                lvl = "" if pct == 0 else ("l1" if pct < 60 else ("l2" if pct < 100 else "l3"))
                cls = lvl
                title = f"{d}: {int(pct)}% executed"
            if d == date.today().isoformat():
                cls += " today"
            cells.append(f'<div class="cell {cls}" title="{title}"></div>')
    labels = "".join(f'<div>{x}</div>' for x in ["M", "T", "W", "T", "F", "S", "S"])
    return ('<div style="display:flex;gap:6px;align-items:flex-start">'
            f'<div class="boss-days">{labels}</div>'
            f'<div class="boss-heat">{"".join(cells)}</div></div>')


def pipeline_strip(stages):
    """stages = [{label, ok, note}] -> connected stage pills."""
    html = '<div class="boss-pipe">'
    for s in stages:
        cls = "done" if s.get("ok") else "todo"
        html += (f'<div class="stage {cls}"><div class="name">'
                 f'<span class="dot"></span>{_esc(s.get("label",""))}</div>'
                 f'<div class="note">{_esc(s.get("note",""))}</div></div>')
    return html + "</div>"


def timeline(events):
    """events = [{start, title, attendees}] -> vertical day timeline."""
    if not events:
        return ('<div class="boss-card"><div class="label">CALENDAR</div>'
                '<div class="value" style="font-size:1.15rem">Empty or not connected</div>'
                '<div class="sub">Every hour is yours. Sync Google to see the real picture.</div></div>')
    html = '<div class="boss-timeline">'
    for ev in events[:10]:
        t = str(ev.get("start", ""))[11:16]
        title = ev.get("title", "(untitled)")
        who = f'{ev.get("attendees",0)} people' if ev.get("attendees") else "solo"
        html += (f'<div class="ev"><div class="time">{_esc(t)}</div>'
                 f'<div class="title">{_esc(title)}</div>'
                 f'<div class="meta">{_esc(who)}</div></div>')
    return html + "</div>"


def brief(text, kicker="TODAY'S BRIEF (DRILL)"):
    if not text:
        return ('<div class="boss-card"><div class="label">TODAY\'S BRIEF</div>'
                '<div class="value" style="font-size:1.05rem">Not generated yet</div>'
                '<div class="sub">Run the morning stage (Pipeline tab) to get today\'s orders.</div></div>')
    import re
    body = _esc(text)
    body = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", body)
    body = body.replace("\n", "<br/>")
    return f'<div class="boss-brief"><div class="kicker">{_esc(kicker)}</div>{body}</div>'


def health_board(health):
    if not health:
        return ('<div class="boss-card"><div class="label">BRAIN HEALTH</div>'
                '<div class="sub">No calls recorded yet.</div></div>')
    html = ""
    for name, info in health.items():
        ok = info.get("ok")
        dot = "ok" if ok else "bad"
        when = info.get("at", "")[11:16]
        err = info.get("err", "")
        html += (f'<div class="boss-health"><span class="dot {dot}"></span>'
                 f'<span class="name">{_esc(name)}</span>'
                 f'<span class="info">{_esc(when)} {"" if ok else _esc(err[:70])}</span></div>')
    return html


def fact_card(kind, text):
    return f'<div class="boss-fact"><span class="kind">{_esc(kind)}</span>{_esc(text)}</div>'


def tags(items, gold=False):
    cls = "boss-tag gold" if gold else "boss-tag"
    return "".join(f'<span class="{cls}">{_esc(i)}</span>' for i in items)


def sparkline(values, width=260, height=46):
    vals = [float(v) for v in values][-30:]
    if len(vals) < 2:
        return '<div class="sub">not enough data yet</div>'
    lo, hi = min(vals), max(vals)
    span = (hi - lo) or 1
    pts = " ".join(f"{round(i / (len(vals) - 1) * width,1)},{round(height - (v - lo) / span * height,1)}"
                   for i, v in enumerate(vals))
    return (f'<svg width="{width}" height="{height}" viewBox="0 0 {width} {height}" '
            f'style="max-width:100%"><polyline fill="none" stroke="{GOLD_DEEP}" stroke-width="2" '
            f'points="{pts}"/></svg>')
