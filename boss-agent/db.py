"""SQLite memory. One database = one truth. All personas read/write the same tables."""
import sqlite3
from datetime import date, datetime, timedelta

from config import DB_PATH

SCHEMA = """
CREATE TABLE IF NOT EXISTS kv        (k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS daily     (d TEXT PRIMARY KEY, planned INT, executed INT, hours REAL, note TEXT);
CREATE TABLE IF NOT EXISTS reps      (id INTEGER PRIMARY KEY AUTOINCREMENT, d TEXT, track TEXT, count INT);
CREATE TABLE IF NOT EXISTS revenue   (id INTEGER PRIMARY KEY AUTOINCREMENT, d TEXT, amount REAL, note TEXT);
CREATE TABLE IF NOT EXISTS journal   (d TEXT, text TEXT);
CREATE TABLE IF NOT EXISTS chat_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ts TEXT, persona TEXT, user_msg TEXT, reply TEXT, learned INT DEFAULT 0,
    kind TEXT DEFAULT 'advisor');
CREATE TABLE IF NOT EXISTS plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    d TEXT, kind TEXT, text TEXT, created TEXT);
CREATE TABLE IF NOT EXISTS memories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created TEXT, kind TEXT, text TEXT, active INT);
CREATE TABLE IF NOT EXISTS email_facts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, fetched TEXT, sender TEXT, subject TEXT,
    snippet TEXT, needs_action INT);
"""


def connect():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    con.executescript(SCHEMA)
    return con


# ---- profile / kv ----
def set_kv(k, v):
    with connect() as con:
        con.execute("REPLACE INTO kv(k, v) VALUES(?, ?)", (k, str(v)))


def get_kv(k, default=""):
    with connect() as con:
        row = con.execute("SELECT v FROM kv WHERE k=?", (k,)).fetchone()
    return row["v"] if row else default


# ---- daily blocks ----
def log_day(planned, executed, hours=None, note=None):
    d = date.today().isoformat()
    with connect() as con:
        con.execute("REPLACE INTO daily(d, planned, executed, hours, note) VALUES(?,?,?,?,?)",
                    (d, int(planned), int(executed), hours or 0.0, note))


def recent_days(n=30):
    """Last n days INCLUDING today (n rows, not n+1)."""
    start = (date.today() - timedelta(days=max(n - 1, 0))).isoformat()
    with connect() as con:
        return con.execute("SELECT * FROM daily WHERE d>=? ORDER BY d", (start,)).fetchall()


# ---- reps ----
def add_rep(track, count=1, d=None):
    with connect() as con:
        con.execute("INSERT INTO reps(d, track, count) VALUES(?,?,?)",
                    (d or date.today().isoformat(), track, int(count)))


def reps_between(start, end):
    with connect() as con:
        rows = con.execute(
            "SELECT track, SUM(count) AS c FROM reps WHERE d>=? AND d<=? GROUP BY track",
            (start, end)).fetchall()
    return {r["track"]: r["c"] for r in rows}


# ---- revenue ----
def add_revenue(amount, note=""):
    with connect() as con:
        con.execute("INSERT INTO revenue(d, amount, note) VALUES(?,?,?)",
                    (date.today().isoformat(), float(amount), note))


def total_revenue():
    with connect() as con:
        row = con.execute("SELECT SUM(amount) AS t FROM revenue").fetchone()
    return row["t"] or 0.0


# ---- journal (local only — mirror sends summary, not the text) ----
def add_journal(text):
    with connect() as con:
        con.execute("INSERT INTO journal(d, text) VALUES(?,?)",
                    (date.today().isoformat(), text))


def last_journal(n=1):
    with connect() as con:
        return con.execute("SELECT d, text FROM journal ORDER BY rowid DESC LIMIT ?", (n,)).fetchall()


# ---- emails ----
def set_email_facts(rows):
    """rows = [(sender, subject, snippet, needs_action)] — replaces today's cache."""
    with connect() as con:
        con.execute("DELETE FROM email_facts")
        con.executemany(
            "INSERT INTO email_facts(fetched, sender, subject, snippet, needs_action) "
            "VALUES(?,?,?,?,?)",
            [(date.today().isoformat(), s, su, sn, int(na)) for s, su, sn, na in rows])


def email_actions(limit=8):
    with connect() as con:
        return con.execute(
            "SELECT sender, subject, snippet FROM email_facts WHERE needs_action=1 "
            "ORDER BY id LIMIT ?", (limit,)).fetchall()


# ---- memories (what the agent knows about you, acquired over time) ----
def add_memories(items):
    """items = [(kind, fact)] — dedup happens at extraction time."""
    with connect() as con:
        con.executemany("INSERT INTO memories(created, kind, text, active) VALUES(?,?,?,1)",
                        [(date.today().isoformat(), str(k)[:20], str(t)[:240]) for k, t in items])


def remember(kind, text):
    add_memories([(kind, text)])


def all_memories(limit=80):
    with connect() as con:
        return con.execute(
            "SELECT id, created, kind, text FROM memories WHERE active=1 "
            "ORDER BY id DESC LIMIT ?", (limit,)).fetchall()


def forget_memory(memory_id):
    with connect() as con:
        con.execute("UPDATE memories SET active=0 WHERE id=?", (int(memory_id),))


def save_profile(profile_dict):
    import json
    set_kv("profile", json.dumps(profile_dict, ensure_ascii=False, indent=1))


def load_profile():
    import json
    raw = get_kv("profile")
    if not raw:
        return {}
    try:
        return json.loads(raw)
    except Exception:
        return {}


# ---- pipeline cache (morning brief / evening scorecard / weekly review) ----
def save_plan(kind, text):
    with connect() as con:
        con.execute("INSERT INTO plans(d, kind, text, created) VALUES(?,?,?,?)",
                    (date.today().isoformat(), kind, text,
                     datetime.now().isoformat(timespec="minutes")))


def get_plan(kind, d=None):
    d = d or date.today().isoformat()
    with connect() as con:
        return con.execute(
            "SELECT text, created FROM plans WHERE d=? AND kind=? ORDER BY id DESC LIMIT 1",
            (d, kind)).fetchone()


def plan_history(kind, limit=10):
    with connect() as con:
        return con.execute(
            "SELECT d, text, created FROM plans WHERE kind=? ORDER BY id DESC LIMIT ?",
            (kind, limit)).fetchall()


# ---- chat transcripts: every conversation is recorded and retrievable ----
def log_turn(persona, user_msg, reply, learned=0, kind="advisor"):
    with connect() as con:
        con.execute(
            "INSERT INTO chat_log(ts, persona, user_msg, reply, learned, kind) "
            "VALUES(?,?,?,?,?,?)",
            (datetime.now().isoformat(timespec="seconds"), persona,
             str(user_msg)[:4000], str(reply)[:6000], int(learned), kind))


def recent_turns(n=6):
    with connect() as con:
        rows = con.execute(
            "SELECT ts, persona, user_msg, reply FROM chat_log ORDER BY id DESC LIMIT ?",
            (n,)).fetchall()
    return list(reversed(rows))


def transcript_count():
    with connect() as con:
        return con.execute("SELECT COUNT(*) c FROM chat_log").fetchone()["c"]


def search_transcripts(query, limit=6):
    """Keyword search over transcripts (SQLite FTS5 is unavailable in this build -> LIKE ranking)."""
    terms = [t for t in str(query).lower().split() if len(t) > 3][:6]
    if not terms:
        return []
    with connect() as con:
        rows = []
        for t in terms:
            like = "%" + t + "%"
            rows.extend(con.execute(
                "SELECT ts, persona, user_msg, reply FROM chat_log "
                "WHERE lower(user_msg) LIKE ? OR lower(reply) LIKE ? ORDER BY id DESC LIMIT ?",
                (like, like, limit)).fetchall())
        seen, out = set(), []
        for r in rows:
            if r["ts"] + r["user_msg"][:40] in seen:
                continue
            seen.add(r["ts"] + r["user_msg"][:40])
            out.append(r)
        return out[:limit]


def save_chat_summary(text):
    set_kv("chat_summary", str(text)[:2400])


def load_chat_summary():
    return get_kv("chat_summary", "")
