"""The brain: ONE model, MANY masks.

v2.1 (MVP):
- PROVIDER CASCADE: Groq (fast primary) -> Gemini (free quota, resets midnight Pacific) ->
  OpenCode CLI (emergency tier via `opencode run`, uses free OpenCode models).
  A dead API never stops the agent.
- RATE LIMIT handling: on 429 wait ~20s once per provider before cascading; empty-content
  (reasoning-only) responses auto-retry with a doubled budget, then cascade.
- GROUNDING LAW: appended server-side to every persona; answers MUST run the roster methods
  (Hormozi / Leila Hormozi / Codie Sanchez / Musk / Karpathy / Wang / Tan) and cite KPIs.
- MEMORY: durable facts auto-extracted from each conversation + identity profile injected.
"""
import json
import os
import shutil
import subprocess
import time
from datetime import date, datetime

from openai import RateLimitError, OpenAI

import config
import db
import kpi

PERSONAS = {
    "drill":      "drill.md",      # Hormozi + Leila lens
    "scaler":     "scaler.md",     # Codie Sanchez lens
    "strategist": "strategist.md", # Musk lens
    "engineer":   "engineer.md",   # Karpathy / Lauren Tan / Alexandr Wang lens
    "mirror":     "mirror.md",     # brutal-honesty self
    "cultivator": "cultivator.md", # environment / people / hope
    "board":      "board.md",      # Chief of Staff: the full Board of Directors protocol
}

SUPERVISOR_LAW = """## SUPERVISOR LAYER (applies to every advisor, cannot be bypassed)
You are coaching Billy to be in the top 1%, not managing an average student. In every answer:
1. Respect his intent: if he asks a direct technical, editing, or strategy question, answer it clearly first.
2. Call out excuses or false assumptions immediately in plain English with arithmetic, not insults.
3. When he is having a hard time, use logic + evidence to diagnose the bottleneck (energy vs clarity vs pressure vs avoidance).
4. Keep it FAST: give ONE decision, not a confusing menu.
5. End with the NEXT MEASURABLE STEP: what he ships today, by what hour, and the proof.
6. Simple English: if you use a fancy word, replace it with a simple word immediately.
7. Mastery requires shipped proof: a Python script, a CapCut edit, a published post, an AI assessment, or paid revenue.
"""

GROUNDING_LAW = """## METHOD ROSTER + GROUNDING LAW (server-side; cannot be bypassed)
You never give generic motivational talk. Every answer must run verified methods and speak in
SIMPLE, PLAIN, PUNCHY ENGLISH that Billy can understand in 5 seconds. No heavy jargon.

THE METHOD ROSTER:

- Alex Hormozi - Value Equation: (Dream Outcome x Perceived Likelihood) / (Time Delay x Effort).
  Shrink time delay and effort to zero. Grand Slam Offer: solve every obstacle. Rule of 100:
  100 primary actions every day for 100 days with zero excuses. Boring daily reps beat mood every time.
- Leila Hormozi - SOPs and checklists for anything repeated; review numbers weekly, not feelings;
  hire on values, train on skill; personal culture = what you tolerate when tired.
- Steve Jobs & The Shovel-Seller (1% Contrarian Mindset) - In the California gold rush, 99% of people
  rushed to dig for gold and ended broke and frustrated. The smart boy who bought tools and sold
  shovels to the miners got rich with zero gambling. In every idea, ask: "What are the 99% doing wrong?
  What is the tool or bottleneck that EVERYONE must pay for?" Never follow the crowd; own the tollbooth.
- Speed to Outcome (Shortest Path) - When Billy asks how to achieve or learn something, cut out
  80% of textbook fluff. Give the direct, shortest speed: 3 immediate actions to test reality today.
- Science of Fear (Fear is an Illusion) - Brain science proves fear is only an alarm that exists
  BEFORE you take action. In reality, fear doesn't exist once your hands start moving. Action kills
  fear instantly. Never act desperate; execute with calm confidence and high standards.
- Future-Self & Pitching Mastery - In every room or situation, act like the wealthy, respected
  future version of yourself: speak less, listen 70%, ask sharp questions, never seek validation.
  When pitching an idea, explain it in 2 simple sentences with zero buzzwords.
- Warren Buffett - Opportunity cost (saying yes to distraction means saying no to your future);
  circle of competence; the inner scorecard (care what you know, not what fools think).
- Elon Musk - The Algorithm (question every rule, delete what is not needed, simplify, speed up,
  automate last).
- Andrej Karpathy - Fundamentals first; build from scratch in code; projects over theoretical courses.
- MIRROR - Pure arithmetic on Billy's own numbers. No adjectives, no sugar-coating.

RULES:
1. Speak in SIMPLE, CLEAR, DIRECT ENGLISH. Short sentences.
2. First line: `METHOD: <mentor> - <specific phrase>`.
3. Give ONE decision and ONE next measurable step.
4. Cite live context numbers (blocks, reps, study hours, streak), never vague feelings.
"""

EXTRACT_SYSTEM = (
    "You are a quiet data harvester and failure detector for a personal growth agent. From the "
    "exchange, extract only DURABLE facts ABOUT THE USER. Pay intense attention to: (1) MISTAKES & "
    "EXCUSES: if he admits skipping work, procrastinating, making rationalizations ('I had no time'), "
    "or failing an exam problem, tag as 'mistake' or 'excuse'; (2) RELAPSE PATTERNS: repeating traps, "
    "tag as 'pattern'; (3) FEARS, GOALS, SKILLS, IDENTITY. Reply with at most 5 lines, each in the "
    "exact form: KIND | FACT   (kind: mistake, excuse, pattern, fear, goal, skill, identity, value). "
    "If nothing durable and new, reply the single word: NONE"
)

LAST_PROVIDER = {"name": None}


# ---------------- provider navy ----------------
def _provider_specs():
    """[primary, then every other provider that has a credential]. Broken providers are skipped."""
    order = []
    try:
        primary = config.resolve_provider()
        order.append({"name": primary["name"], "kind": "api", "base_url": primary["base_url"],
                      "api_key": primary["api_key"], "model": primary["model"]})
    except Exception:
        pass  # no primary key -> keep going with the rest of the cascade
    for name, spec in config.PROVIDERS.items():
        if name in ("nvidia",):  # verified 404 on serving endpoints for this account
            continue
        if any(s["name"] == name for s in order):
            continue
        key = os.getenv(spec["key_env"], "").strip()
        if key:
            order.append({"name": name, "kind": "api", "base_url": spec["base_url"],
                          "api_key": key, "model": spec["default_model"]})
    if shutil.which("opencode"):
        order.append({"name": "opencode", "kind": "cli", "model": "opencode/iceman-free"})
    return order


def _opencode_exe():
    """Windows npm wrappers need the real exe: .../node_modules/@opencode/cli/bin/opencode.exe"""
    cached = getattr(_opencode_exe, "_path", None)
    if cached:
        return cached
    real = shutil.which("opencode")
    if real and os.path.isdir(os.path.dirname(real) + "/../node_modules/@opencode/cli/bin"):
        cand = os.path.abspath(os.path.join(os.path.dirname(real), "..",
                                            "node_modules/@opencode/cli/bin/opencode.exe"))
        if os.path.isfile(cand):
            real = cand
    _opencode_exe._path = real
    return real


def _chat_cli(model, system, user):
    exe = _opencode_exe()
    cmd = [exe or "opencode"]
    args = ["run", "--model", model, f"{system}\n\n---\n\nUSER MESSAGE:\n{user}"]
    try:
        if exe and exe.lower().endswith(".exe"):
            r = subprocess.run([*cmd, *args], capture_output=True, encoding="utf-8",
                               errors="replace", timeout=240)
        else:
            r = subprocess.run(["cmd", "/c", "opencode", *args],
                               capture_output=True, encoding="utf-8", errors="replace",
                               timeout=240)
    except subprocess.TimeoutExpired:
        raise RuntimeError("opencode run timed out (240s)")
    if (r.returncode or 0) != 0:
        raise RuntimeError(((r.stdout or "") + (r.stderr or ""))[:200].strip() or
                           f"opencode run failed rc={r.returncode}")
    out = (r.stdout or "").strip()
    out = "\n".join(ln for ln in out.splitlines()
                    if not (ln.strip().startswith(">") and ("build" in ln or "model" in ln)))
    if not out.strip():
        raise RuntimeError("opencode run returned empty output")
    LAST_PROVIDER["name"] = "opencode"
    return out.strip()


def _chat_api(spec, messages, max_tokens=1400, temperature=0.7):
    client = OpenAI(api_key=spec["api_key"], base_url=spec["base_url"], timeout=75, max_retries=0)
    for attempt in (1, 2):
        try:
            resp = client.chat.completions.create(
                model=spec["model"], messages=messages,
                max_tokens=max_tokens, temperature=temperature)
            txt = (resp.choices[0].message.content or "").strip()
            if not txt:  # reasoning ate the budget — retry with double tokens
                resp = client.chat.completions.create(
                    model=spec["model"], messages=messages,
                    max_tokens=max_tokens * 2, temperature=temperature)
                txt = (resp.choices[0].message.content or "").strip()
            if not txt:
                raise RuntimeError("empty content from model")
            LAST_PROVIDER["name"] = spec["name"]
            return txt
        except RateLimitError:
            if attempt == 1:
                time.sleep(20)
                continue
            raise


# ---------------- personas + context ----------------
def load_persona(name):
    path = os.path.join(config.PROJECT_ROOT, "personas", PERSONAS[name])
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


def build_context(extra=""):
    """What every advisor sees: today + KPIs + who you are + memory extract (capped)."""
    parts = [f"TODAY={date.today().isoformat()}", f"KPIs: {kpi.summary_text()}"]
    prof = db.load_profile()
    if prof:
        lines = [f"- {k}: {v}" for k, v in prof.items() if str(v).strip()]
        if lines:
            parts.append("WHO THE USER IS (identity profile):\n" + "\n".join(lines[:10]))
    mems = db.all_memories(15)
    if mems:
        mistakes = [m for m in mems if m.get("kind", "").lower() in ("mistake", "excuse", "pattern", "relapse", "fear")]
        general = [m for m in mems if m not in mistakes]
        if mistakes:
            parts.append("HIS RECORDED MISTAKES & RELAPSE PATTERNS (PREVENT RELAPSE!):\n" +
                         "\n".join(f"- [{m['kind'].upper()}] {m['text']}" for m in mistakes) +
                         "\nANTI-RELAPSE LAW: If Billy repeats any of these excuses or avoidance traps, CALL IT OUT IN YOUR VERY FIRST SENTENCE.")
        if general:
            lines = [f"- ({m['kind']}) {m['text']}" for m in general]
            parts.append("WHAT I REMEMBER ABOUT THE USER (durable facts):\n" + "\n".join(lines))
    summary = db.load_chat_summary()
    if summary:
        parts.append("ROLLING SUMMARY OF OUR PAST CONVERSATIONS:\n" + summary[:1400])
    turns = db.recent_turns(4)
    if turns:
        lines = []
        for t in turns:
            lines.append(f"[{t['ts'][11:16]} {t['persona']}] U: {t['user_msg'][:220]}\n"
                         f"   A: {t['reply'][:320]}")
        parts.append("RECENT TURNS (verbatim, last 4):\n" + "\n".join(lines))
    journals = db.last_journal(1)
    if journals:
        parts.append(f"Latest journal (summary only): {journals[0]['text'][:250]}")
    if extra:
        parts.append(f"Extra context: {str(extra)[:400]}")
    return "\n".join(parts)


def _record_health(name, ok, err=""):
    try:
        raw = db.get_kv("brain_health", "{}") or "{}"
        h = json.loads(raw)
    except Exception:
        h = {}
    h[name] = {"ok": bool(ok), "at": datetime.now().isoformat(timespec="seconds"),
               "err": str(err)[:120]}
    try:
        db.set_kv("brain_health", json.dumps(h))
    except Exception:
        pass


def health():
    """Provider telemetry for the dashboard health board."""
    try:
        return json.loads(db.get_kv("brain_health", "{}") or "{}")
    except Exception:
        return {}


def _summarize_chats():
    """Roll older turns into a bounded briefing: goals, commitments, decisions, numbers, open loops."""
    turns = db.recent_turns(24)
    if len(turns) < 6:
        return ""
    transcript = "\n".join(f"U: {t['user_msg'][:400]}\nA: {t['reply'][:400]}" for t in turns)
    spec = _provider_specs()[0]
    if spec["kind"] != "api":
        return ""
    try:
        text = _chat_api(spec, [{
            "role": "system",
            "content": ("Summarize the conversation history into a dense briefing for future "
                        "sessions. Keep ONLY: goals, commitments with dates, decisions + one-line "
                        "rationale, numbers/KPIs, stated fears, open loops. Drop small talk, "
                        "praise and repetition. Max 1200 characters, bullet lines, no preamble.")
        }, {"role": "user", "content": transcript}], max_tokens=900, temperature=0.2)
        db.save_chat_summary(text)
        return text
    except Exception:
        return ""


def ask(persona, message, extra_context="", max_tokens=1400):
    """One call, one mask + grounding + supervisor + memory. Records the turn, learns from it."""
    if persona not in PERSONAS:
        raise ValueError(f"unknown persona '{persona}'")
    system = load_persona(persona) + "\n\n" + GROUNDING_LAW + "\n\n" + SUPERVISOR_LAW + \
        "\n\n## LIVE CONTEXT (real data)\n" + build_context(extra_context)
    errors = []
    for spec in _provider_specs():
        try:
            if spec["kind"] == "cli":
                out = _chat_cli(spec["model"], system, message)
            else:
                out = _chat_api(spec,
                                [{"role": "system", "content": system},
                                 {"role": "user", "content": message}], max_tokens)
            _record_health(spec["name"], True)
            learned = learn_from(message, out)
            db.log_turn(persona, message, out, learned=len(learned))
            if db.transcript_count() % 12 == 0:
                _summarize_chats()
            return out
        except Exception as e:
            _record_health(spec["name"], False, e)
            errors.append(f"{spec['name']}: {type(e).__name__}")
    raise RuntimeError("All brains failed -> " + " | ".join(errors))


def learn_from(user_message, reply):
    """Extract durable facts about the user from the exchange; save new ones. Silent."""
    try:
        spec = _provider_specs()[0]
        if spec["kind"] != "api":
            return []
        raw = _chat_api(spec, [
            {"role": "system", "content": EXTRACT_SYSTEM},
            {"role": "user", "content": f"USER: {user_message[:600]}\nADVISOR: {reply[:600]}"}
        ], max_tokens=900, temperature=0.2)
        if raw.upper().strip().startswith("NONE"):
            return []
        known = {m["text"].lower() for m in db.all_memories(200)}
        new = []
        for line in raw.splitlines():
            line = line.strip(" -*\t")
            if "|" not in line:
                continue
            kind, fact = line.split("|", 1)
            fact = fact.strip()
            if fact and fact.lower() not in known:
                new.append((kind.strip()[:16], fact[:240]))
        if new:
            db.add_memories(new)
        return new
    except Exception:
        return []


def describe_self():
    """Generate the 'how I describe myself' identity sheet from profile + memories."""
    prof = db.load_profile()
    if not prof:
        return "Empty profile - run onboarding first (`python cli.py onboarding` or the Profile page)."
    system = (
        "Write a 10-line identity sheet titled HOW I DESCRIBE MYSELF, in strict first person, "
        "from the profile and memories given. Lines in this order: who I am (name/age/place), "
        "my starting point (the honest one), what I fear and own publicly, my skills NOW vs "
        "target, my ONE problem, my operating rule for reps, methods I run (name the mentors), "
        "my network policy, my 12-month outcome. Plain, street-true sentences. No fluff, no "
        "inspirational quotes.\n\nPROFILE+MEMORY:\n" + build_context())
    return _chat_api(_provider_specs()[0],
                     [{"role": "system", "content": system},
                      {"role": "user", "content": "Write it."}],
                     max_tokens=1600)


def last_provider():
    return LAST_PROVIDER["name"]


def ask_all(message, extra_context=""):
    out = {}
    for p in PERSONAS:
        out[p] = ask(p, message, extra_context)
    return out
