# Turning This Into a Productivity OS — How the System Actually Makes Him Better

> Companion to `01-DEEP-RESEARCH.md` (architecture), `02-PERSONAS.md` (the board), `03-TWELVE-MONTH-PLAN.md`
> (the ladder). This document is not a new plan. It is the answer to one question:
>
> **What has to be true, mechanically, in this system for Billy to still be running it in month 9?**
>
> Research anchors are named techniques and works I am confident exist (Locke & Latham's goal-setting
> theory; Gollwitzer & Sheeran's implementation-intentions meta-analysis; Harkin et al.'s
> meta-analysis of goal monitoring; Leroy on attention residue; Lally et al. on habit formation;
> Roediger & Karpicke on retrieval practice; Ericsson's deliberate practice; Campbell's Law;
> Goodhart's Law). Web search was unavailable during this session, so cite conservatively and
> verify numbers before quoting them as findings. No URLs are fabricated below.

---

## 0. The thesis: this is an operating system, not a plan

A plan is consumed once and forgotten. An operating system is a loop that runs whether or not you
feel like it, and produces a readable output you cannot edit with adjectives.

Billy's five features (calendar, email, personas, tracking, "brutal honesty") are only useful if
they collapse into **one daily loop, one weekly review, one 90-day arc**. Everything else is
decoration. The system has exactly three jobs:

1. **Remove the need to decide what to do.** He wakes up and the day is already chosen (1 problem,
   2 blocks, 1 minimum).
2. **Make quitting visible.** Every planned rep either leaves a public trace by 23:00 or is
   recorded as a miss. There is no third state.
3. **Reflect facts.** The mirror shows numbers and dates, never moods. Cruelty is expensive;
   honesty is free.

Everything in this document is a design rule for those three jobs. If a rule does not serve one of
them, delete it (the deletion rule from STRATEGIST).

---

## 1. Why accountability systems fail — and the countermeasure the system builds in

Every failure mode below has killed more systems than Billy will ever build. The system's design
is the countermeasure; nothing here relies on willpower.

### 1.1 Novelty loss (the system gets boring in week 3)
What happens: the dashboard thrills for 10 days, then becomes wallpaper. New notebooks, new apps,
new templates. "Optimization" becomes the procrastination.
**Countermeasure — boring by design.** The gates never change. Same screens, same order, same
times, same fields, forever (Swyx's "learn in public" / habit literature is unanimous on this:
the structure must be dull enough to survive a bad mood). Novelty budget is spent on *inputs*
(new project, new track, new content) and never on the OS itself. Rule: **any change to the daily
screens requires a 2-week freeze before the change takes effect**, logged in the journal. Boredom
of the ritual is a feature signature, not a bug report.

### 1.2 No external consequence (nothing happens if he skips)
What happens: private trackers produce private lies. Missing Tuesday costs him nothing.
**Countermeasure — external consequence with a name and a date, generated in advance.**
- Every phase ends with a **public artifact he is committed to produce** (a post, a demo, a repo
  release). Now missing a week is visible to humans, not only to himself.
- A **Ulysses contract** (pre-commitment devices; see Bryan, Karlan & Thornton on commitment
  contracts): before each phase he writes one "stake" into the profile — e.g., "if I end the phase
  with no public artifact, I donate $10 to the cause I care least about" or "I do the post anyway,
  titled with the real date of the miss". Money is optional; the public miss is not.
- A weekly public build log (see §3.2) is the standing consequence. He does not need to be brave
  once — the system has already committed him.

### 1.3 Vague goals ("get better at design", "learn AI")
What happens: nothing is failed, so nothing is failed. Vague goals cannot be monitored, and
unmonitored goals reliably decay (Harkin et al., 2016, meta-analysis).
**Countermeasure — no goal exists until it has four parts: a number, a date, an artifact, and a
verification method.** The prompt in the morning gate refuses sentences without a number
(STRATEGIST's "requirements → delete" pass kills vagueness at intake). Applying Locke & Latham:
specific and difficult beats "do your best", *provided* acceptance and feedback exist — which the
evening gate supplies.

### 1.4 Self-report bias (he grades his own week generously)
What happens: "I worked a lot" with 4 hours logged; "I basically shipped it" with nothing uploaded.
This is the most dangerous failure mode because it is invisible.
**Countermeasure — instrument the machine, not the memory.** The system never asks how the day
went; it reads where the day went: git commit SHAs and push timestamps, the live URL of the post,
calendar blocks that actually existed, exported screen-time. Self-report is allowed in exactly one
place (the one-line blocker), and it is labelled as such. **MIRROR may never quote a self-assessment
without a number attached.**

### 1.5 No feedback loop (effort into a void)
What happens: 3 weeks of work with zero signal from outside, so the behaviour has no consequence
and extinguishes.
**Countermeasure — the loop closes the same day.** Evidence is filed within 10 minutes of block
end (§2), and every week at least one artifact faces an audience: a stranger, a client, a reviewer,
a comment section. The metric "reviews received" exists precisely to measure whether the loop
actually closed. Feedback that only comes from himself is not a closed loop; the dashboard must
colour it differently.

### 1.6 Streak fragility (one miss = total collapse)
What happens: the 47-day streak dies on a bad Sunday and he abandons the system for a month,
because restarting at 1 feels like confessing.
**Countermeasure — chunks, not infinity.**
- The streak is **4 weeks**, then it resets *on purpose* (the "block" replaces the "streak").
- A **grace rule**: one miss per fortnight is recorded as "mend", not "break" — the system's own
  label matters (Duolingo's "streak freeze" exists for exactly this practitioner reason).
- The **never-zero rule**: on any day, including exam days and illness, the minimum is 1 rep of
  ≤10 minutes (one commit, one sketch, one paragraph). The minimum protects identity, not volume.
- The **exam triage rule** (his specific case): exam weeks are declared in advance, the OS drops
  to minimum-only mode, and the week is scored against the minimum, not the plan. No lying about
  what happened, and no self-loathing either. A triage week is a plan change, not a moral event.

### 1.7 Shame spirals (the mirror breaks the man instead of the excuse)
What happens: the brutal-honesty persona overshoots, he associates the system with the feeling of
being worthless, and avoidance grows. This is the single most likely failure mode for Billy given
his stated fear of being laughed at.
**Countermeasure — attack the behaviour, never the person; and make every miss produce a scheduled
next rep.** MIRROR's rules (§6) make shame structurally impossible: facts only, one imperative,
no adjectives about *him*. A miss generates "next rep is at 18:00", never a verdict on his
character. Tuning knob already present in `02-PERSONAS.md`: after 3 flat days, volume drops and
structure rises.

### 1.8 Isolation (no mentors, no peers who build)
What happens: no one corrects his blind spots; he optimizes alone into a private cult of one.
**Countermeasure — the board + a scheduled stranger.** The personas are a proxy for mentors (their
value is that they always read his data), but proxies rot. The OS schedules **one real external
input per week**: one review given to a stranger's repo, one question in a community, one human
conversation about his work. Found people are found by reps — study partners, hackathons, code
review exchanges (CULTIVATOR's rule).

### 1.9 Scope creep (the OS eats the work)
What happens: he spends more time on the tracker than on the reps. Real risk, given he will build
the agent himself.
**Countermeasure — one active problem at a time; every new goal kills an old one; the tracker's
feature list is frozen after v1.** The 03-TWELVE-MONTH-PLAN rule: a new topic must kill one and
the artifact. Tracker time itself is capped at 10 min/day, enforced by the gates' fixed question
count.

---

## 2. The minimum effective accountability loop

Five steps. If any step is removed, the loop fails. The data column is what the SQLite DB must
actually hold; the closure column is what makes the loop *close* (the thing that makes a lie
impossible or expensive).

| Step | The act | Exact data the system holds | What closes it |
|---|---|---|---|
| **1. COMMIT** (evening before, 60 s) | Tomorrow's plan is written before tomorrow starts | `date, track, block_count, one_problem (string), done_when (string), if_then (1 line), exam_flag (bool)` | The plan is timestamped **before** 07:00 the next day. A plan written after the day began is marked LATE and scores 0.5 |
| **2. FRICTION DOWN** (pre-block, 60 s) | Remove the decision cost: open files, close tabs, phone out of room, trigger-stated | `pre_block_checklist (4 bools), distractor_names`, `if_then` | 4 of 4 boxes, or the block doesn't start. Implementation intentions ("if X then Y") are the single most replicated cheap win in the goal literature (Gollwitzer & Sheeran's meta-analysis of if-then plans) |
| **3. ACTION** (90-min block) | One problem, one tab set, distraction log on paper/one line | `block_start, block_end, track, topic, uninterrupted_minutes, distraction_log[hh:mm, trigger, action]` | The block is real only if evidence follows. Distractions are *logged, not judged* — the log is input for CULTIVATOR's environment fixes and the Sunday review, not a shame signal |
| **4. IMMEDIATE EVIDENCE** (≤10 min after block) | Publish or file the trace: commit SHA, live URL, screenshot in /evidence/ | `evidence_type (url|sha|file), evidence_locator, minutes_since_block, what_it_proves (5 words)` | **A URL or a commit hash.** This is the hinge of the whole OS: the loop only closes on an identifier an outsider can check. Evidence filed >10 min later is dropped to "late". Missing = `NOT RECORDED`, never `0` |
| **5. WEEKLY REVIEW** (Sunday, 30 min, with the board) | Score the week against the numbers, pick ONE change | all `daily_log`, `kpis` rows, advisor verdicts, `decision (one line), one_change (one line), stakes (one line)` | One decision + one change, timestamped. A review with no decision is not a review |

Two structural rules make the loop work:

- **The loop is small on purpose.** 5 steps, 3 screens, under 10 minutes/day of admin. Accountability
  systems that require more admin than work are abandoned in week two (Billy will rebuild this
  system forever if allowed).
- **The loop never forgives "basically done."** Every step ends in an artifact, a number, or a
  timestamp. That is the entire trick.

---

## 3. Making it public and provable

### 3.1 Why beginner work must be posted (especially for him)
His stated fear — being laughed at for posting beginner work — is the constraint that determines
the rest of the design. Two facts settle it:

1. **Nobody is watching yet.** At the start he is showing beginner work to no one: the audience of
   a beginner is tiny, and the expected cost of a stranger's ridicule is small. Meanwhile the
   certain cost of hiding is a year of invisible work. MIRROR's job is to make this exchange rate
   visible every time the fear surfaces: expected value of the post vs. guaranteed zero of the
   draft folder.
2. **Bad public work can be improved in public; hidden work cannot.** The public record is the
   only asset that compounds. Every visible rep is simultaneously practice, portfolio, proof, and
   magnet for the mentors and clients he does not have (Kevin Kelly's "1000 true fans" logic:
   a small, slowly built real audience is enough).

The exposure ladder (never jump rungs): private sketch → post to a niche community → share with
one real human → publish on his own portfolio. One rung per exam-free week, scheduled like a rep.

### 3.2 The build-in-public flywheel
The public weekly log is the engine. Format: what I built, what broke, one number, one thing
learned. The flywheel, in his exact case:

> ship small artifact → record it publicly → strangers give 1-2 corrections → he fixes visibly →
> the fixed artifact is better than a private one ever was → he now has a reason to ship again →
> recruiters/maintainers/clients see a *person who finishes things* → referrals and paid reps
> arrive → cash and hours fund better reps.

"Learn in public" (Shawn Wang's formulation) is the strategy name for this. The system's only job
in the flywheel is **forcing step 2 to happen on a schedule**, because step 2 is the one that
requires the part of him that is afraid.

**Rules to prevent the flywheel becoming a content addiction:** consumption → same-week output
(already in the plan); posting is capped at the artifact's cadence (1 build-log post per week,
extra posts only if they *teach* something he shipped); time spent producing the post is not
counted as build hours.

### 3.3 What actually gets a junior hired (portfolio-first, honest version)
For a 20-year-old with no experience, no mentors, and a cracked laptop, the hiring market reads in
this order — which means his build order must be in this order:

1. **A live artifact with a URL.** Something he made that works and that a stranger can open in
   30 seconds. This beats any description of skills on a CV by an order of magnitude.
2. **Repos that show craft.** README that explains the problem and trade-offs (not just "how to
   run"), a few well-chosen commits, one design decision written down. Interviewers spend about
   a minute on a repo; the README is the whole minute.
3. **Proof of other humans' signals.** A merged PR to someone else's project (Google Summer of
   Code style structured programs, or a small fix to a tool he actually uses), a client
   deliverable with a name attached, a hackathon result, a reference from a freelancer he
   worked under. This is the "has worked with others" signal, which is the thing a degree
   cannot give.
4. **Referrals.** Consistently reported in hiring research and recruiter practice as one of the
   highest-converting channels, and the only one available without a brand. Referrals come from (3):
   the people he met doing the
   work. One real conversation per week (§1.8) is how a student with no network manufactures
   them.
5. **Certificates.** A resume-screen helper at best, a differentiator at none. Google Career
   Certificates and the marketing certs in his curriculum shelf go *after* practice reps, never
   instead. They do not survive contact with a take-home test.
6. **Course completions.** Nearly worthless alone; the degree keeps the doors at HR open but does
   not open the ones he wants.

Practical consequence: **the CS50/agent/dev dashboard project he is building IS the portfolio
piece.** It should be the second public repo with a README written to be read by a stranger.

### 3.4 Sequencing learning over 12 months (the loop that repeats)
Every 4-week chunk contains exactly one unit of this cycle, and every cycle ends in something a
stranger can see:

```
FUNDAMENTALS (learn by typing) → PROJECT (real user or real use) → PUBLIC ARTIFACT (URL/SHA)
   → FEEDBACK (from outside) → PAID OR CONTRIBUTED WORK (money or merged PR) → next cycle
```

Learning rules that hold through the year, all documented outside this doc: implement the thing
from scratch rather than watch the tutorial (Karpathy's advice; the "type the code" rule);
retrieval practice beats re-reading (Roediger & Karpicke), so every lecture ends with a blank-page
recall and every topic gets Anki cards with dates on them; interleave sub-skills instead of
blocking one for weeks; use the Feynman pass on any concept he cannot explain in 5 minutes to a
friend, and turn that explanation into that week's public post.

---

## 4. The one operating system: gates, screens, fields

Constraints it respects: **cracked laptop, low bandwidth, lectures, exams, no mentor.** So:
terminal-first, offline-capable, text formats, files not dashboards (a Streamlit board later if
the laptop holds up; a tty screen never needs it). Download video at the library once, not every
night. **Five gates. One screen each. No gate takes more than 3 minutes.**

### GATE 1 — MORNING GATE (07:00, 3 minutes) — plan + identity
The screen answers one question: *what is the ONE problem today, and what is the never-skip
minimum?*

```
╔══ MORNING GATE ══ Tue 14 Nov · exam week: NO ═════════════════════╗
║ IDENTITY (read, don't type): "I ship every day. Publicly."        ║
║                                                                   ║
║ THE ONE PROBLEM TODAY:                                            ║
║   "Make the char-RNN train loop run on my own dataset"            ║
║   DONE WHEN: loss curve PNG saved to /evidence/ + commit pushed   ║
║                                                                   ║
║ BLOCK 1  07:30-09:00   track C (AI)   problem: above              ║
║   IF phone unlocks THEN phone goes to the shelf, 5 breaths,       ║
║      timer restarts.                                              ║
║ BLOCK 2  15:30-16:30   track A (design) "club flyer v2"           ║
║                                                                   ║
║ NEVER-SKIP MINIMUM: 1 public commit or 1 uploaded rep (≤10 min)   ║
║ EVENING PROOF DUE: 1 URL or commit SHA, filed by 23:00            ║
║ Committed at 06:55 by Billy. (Plan written before 07:00 ✓)        ║
╚═══════════════════════════════════════════════════════════════════╝
```
Fields: `date, identity_line, one_problem, done_when, blocks[time,track,problem], if_then,
minimum, exam_flag, committed_at`. The identity statement is **fixed** — chosen once, printed for
a quarter. Changing it weekly is identity shopping.

### GATE 2 — BLOCK GATE (block start, 30 seconds) — friction down
```
╔══ BLOCK GATE ══ 07:30-09:00 (90 min) · track C · problem: train loop ╗
║ [x] one problem open  [x] tabs: 3 max  [x] phone other room          ║
║ [x] evidence target named: /evidence/loss.png + commit               ║
║ Distraction log line: [hh:mm | trigger | what I did]                 ║
║ One problem at a time is law. Start.                                  ║
╚══════════════════════════════════════════════════════════════════════╝
```
Four checkboxes. If any is unchecked the block does not start. (Attention residue research —
Leroy — is why "one problem" and "3 tabs" are rules, not preferences.)

### GATE 3 — EVENING GATE (22:30, 3 minutes) — score + evidence
```
╔══ EVENING GATE ══ Tue 14 Nov ═════════════════════════════════════╗
║ Planned 2 blocks / executed 2 → score 100%   streak: 12            ║
║ EVIDENCE: commit 4f2a91b · "proper train loop, loss.png"           ║
║ Minimum met: YES                                                  ║
║ Reps: 1 code · 0 pitches · 1 post (none)                          ║
║ Distractions logged: 3 (phone 2 · "news" 1)                       ║
║                                                                   ║
║ BLOCKER (one line, your words — self-report, flagged as such):     ║
║   "dataloader shape bug cost me 40 min"                            ║
║ TOMORROW 07:30 first block: "fix shape bug, then 100 epochs"       ║
║ Go to sleep now. Nothing else on this screen.                      ║
╚════════════════════════════════════════════════════════════════════╝
```
Fields: `blocks_planned, blocks_executed, day_score, streak_days, minimum_met, evidence[],
reps{}, distraction_log[], blocker, tomorrow_first_block`. Note the last line: the evening gate's
final function is closing the day, not opening another one.

### GATE 4 — WEEKLY BOARD REVIEW (Sunday 20:00, 30 min) — the five advisors vote
```
╔══ WEEK 14 REVIEW ══ Sun 19 Nov · exams next week: 2 ═══════════════╗
║ EXECUTION   planned 14 / executed 11 → 79%   (target ≥80%)          ║
║ EVIDENCE    pieces 4 (url:4/4) · commits 7 · pitches 0 · $0         ║
║ HOURS       goal-track 16.5/18 · comfort/reps ratio 1.9:1          ║
║ PUBLIC      post published (reach 38) · reviews received: 2        ║
║ BODY        sleep avg 6h41m · screen 4h12m/day                     ║
║                                                                   ║
║ NEXT WEEK: exam triage → minimum-only blocks? [yes/no]             ║
║ ───────────────────────────────────────────────────────────────── ║
║ DRILL: 0 pitches, 0 dollars. Two weeks of no reps in front of      ║
║        humans. You said you wanted sales skill. This is the price. ║
║ STRATEGIST: the flyer is a 2-hour problem wearing an 8-hour one.   ║
║        Delete the font hunt. Ship v2, fix later.                   ║
║ ENGINEER: 11/14 is fine. Commit 4f2a91b shows real work. Keep the  ║
║        100-epoch run, and stop starting new tutorials.             ║
║ MIRROR: You logged 4h31 of phone. That is 4 blocks of your life    ║
║        every day, spent on nothing you remember.                    ║
║ CULTIVATOR: reach 38, zero replies. 1 review of a stranger's repo  ║
║        this week or the wheel stops turning.                       ║
║ ───────────────────────────────────────────────────────────────── ║
║ DECISION (one): track-B pitches drop to 1/week until exams pass.   ║
║ ONE CHANGE: 22:00 phone shutdown, charger in the kitchen.          ║
║ STAKE (already written): if week 17 ships 0 public pieces, post    ║
║   the miss publicly, titled with the date.                         ║
╚════════════════════════════════════════════════════════════════════╝
```
Rules: it votes on numbers, not moods; it makes exactly one decision; and it runs on a hard 30-min
cap, because a review that runs 2 hours is a review that stops happening.

### GATE 5 — THE 90-DAY ARC (day 90, written once, printed everywhere)
```
╔══ 90-DAY ARC ═════════════════════════════════════════════════════╗
║ D1-7    instrumentation: DB, sync, baseline screenshots. Day 0 =   ║
║         honest number (free hours, reps to date).                 ║
║ D8-30   build v1, fix the two worst friction points, ship the    ║
║         first public artifact of any size. Publish it.           ║
║ D31-60  run the loop 6 days/week. Volume beats quality. First     ║
║         stranger feedback. First ask for money or a review.       ║
║ D61-89  goal-cycle completes: fundamentals → project → public     ║
║         artifact → feedback. Track interviews with humans.        ║
║ D90     HARD GATE (below): PASS or REPAIR.                      ║
╚════════════════════════════════════════════════════════════════════╝
```
Repair = 2 weeks, no new topics, structure raised, volume lowered (the DRILL tuning rule).

---

## 5. The brutally honest metrics (ranked) and the anti-gaming rules

These are ranked by how well they predict a good month 12. Campbell's Law and Goodhart's Law are
the operating assumption: **any metric that can be faked will be faked, by him, gently, on a bad
day.** So each metric ships with its guard.

| # | Metric | Why this rank | Anti-gaming rule |
|---|---|---|---|
| 1 | **Public artifacts shipped** (live URLs) | The only metric a stranger verifies in seconds; compounds into portfolio, proof, and referrals | URL must resolve and was not previously used; different project each time; the agent re-loads 2 random URLs/month and marks "broken" if dead; re-posting old work with a new thumbnail = 0 |
| 2 | **Commits on public repos** (authored, pushed/merged) | Unforgeable-ish trail of typed work; the "did he build it" test | Merge or push to default branch required; a commit day counts only if it also ships an evidence line; the agent samples 3 commits/month and asks "what does this change in one sentence?" — unanswered = day void |
| 3 | **Real human interactions** (pitches, reviews given, client convos) | The only metric that manufactures the channel he lacks (referrals) | Requires name + channel + outcome; one line per human per week; "DM sent" does not count, "reply received" does |
| 4 | **Money from strangers** | The least failable signal that exists | Only non-self payments; refunds net out; the number is the number |
| 5 | **Hours in completed, evidence-linked blocks** | Honest effort proxy, useless alone | A block counts only if followed by evidence or a logged miss; "window open" time never counts |
| 6 | **Fear exposures** (posts, talks, streams published) | Directly measures his stated constraint being consumed; predicts whether he keeps shipping | Public URL + reach figure; private recordings = practice, not exposure |
| 7 | **Exam results** | Floor, not ceiling: the degree must not rot, but it will not hire him | Pass threshold per semester; failure triggers triage (fewer reps), never a spiral |
| 8 | **Execution % / streak** | Process scoreboard; deliberately last | Derived from the same rows, so it cannot be inflated independently; exists for the *trend*, not the number |

The composite scorecard the weekly gate shows is 4 numbers only: **artifacts, commits, humans,
hours**. Anything more is a dashboard, and a dashboard is procrastination in a nicer font.

Two rules the system must never break:
1. **Never invent progress.** A missing datapoint prints `NOT RECORDED`. No defaulting to 0, no
   "estimated", no back-filling from memory. Garbage in this DB is worse than a hole, because the
   board will confidently misadvise him.
2. **One metric per rep.** Each planned rep maps to exactly one metric line, so scoring is
   deterministic. Ambiguity in scoring is where self-report bias re-enters.

---

## 6. Tone and psychology: brutal without collapse

### The evidence-based mirror (the core instrument)
MIRROR shows **facts only, no adjectives**. The rule is mechanical: every sentence he sees contains
a number, a date, or an action; adjectives about him are banned; adjectives about the world are
allowed.

- Wrong: "You're lazy and you keep failing yourself."
- Right: "Two weeks. Zero pitches. Zero dollars. Human interactions: 0. You wrote on Oct 3 that
  you wanted sales reps. There is no version of that goal reached by Tuesday except this one: 5
  pitches, logged with names, tonight."
- Wrong: "Pretty good week overall, room for improvement."
- Right: "11 of 14 blocks executed. 4 evidence items. One is a duplicate repo. That's 9."

The mirror's aim is not to hurt. It is to remove the linguistic space where an excuse can live.

### Brutal without collapse
- Facts metabolize; character verdicts cause defensive retreat. The system may describe behaviour
  in unlimited detail and may never diagnose identity.
- Pain is used, but *scheduled*: the MIRROR "name the dry place" pass runs once per week inside
  the review, never in the morning gate. The day starts with a solvable problem, not a wound.
- Every hard truth is legally required to be followed, in the same breath, by **the next rep and
  the time it starts.** This is the difference between a mirror and a whip.
- Shame spirals are detected, not managed: 3 flat days → volume down, structure up, one change
  only. If the system itself has become the trigger for avoidance, that is a *system defect* to be
  repaired in Sunday's review, using the same repair protocol as a failed gate.

### When the system escalates (concrete triggers)
| Trigger | Response |
|---|---|
| 2 consecutive missed blocks (not triage weeks) | Evening gate switches to one question: "which block moves first tomorrow?" Nothing else is scored. |
| 3 flat days (score 3 days <60%) | Volume cut ~50%, advisor count cut to 2 (DRILL + one of his choice), one change this week. |
| 14 days with no human interaction metric | CULTIVATOR takes over the morning gate: today's block includes one conversation, script written for him. |
| 3 days with no evidence filed | Public artifact due date enforced: ship or post the miss, per the pre-written stake. |
| Sleep avg < 6h or screen time trending up 2 weeks | Track D becomes the ONE problem for a week. Everything else is capped at the minimum. |
| Exam week declared | Automatic triage (minimum-only), no review scoring, no DRILL oration. |

### Language rules (applied to every advisor, every screen)
1. **Second person.** "You committed 07:30. It is 08:12."
2. **Present tense.** No "you will do", no past-tense habituation — the rep happens now.
3. **One imperative at a time.** Two imperatives in a paragraph means neither is the next action.
4. **No manufactured shame.** No insults, no hypothetical ridicule, no "you'll never...". The fear
   of being laughed at is his specific wound; the system does not rehearse it.
5. **Never invent progress, optimism, or stats.** The system does not flatter. It does not
   encourage. It reports, then prescribes.
6. **Name the metric and the next rep, always, in that order.**

---

## 7. The 12-month arc for him, with his constraints

Realistic budget, bad-laptop reality, poor-area, no mentors: **term weeks 15–18 goal-hours/week;
holiday weeks 25–30; total ≈ 1,050–1,100 hours in the year.** Six design reps a week, not six hours
a day. Every phase below produces *public* artifacts, because private ones cannot compound.

### PHASE 1 (Months 1–3) — Foundation volume, in public
- **Goal:** finish the CS fundamentals (CS50 + Python + first real tool), 60+ small design reps,
  first public repos, first stranger's eyes on his work.
- **Track:** 1 lecture/day + 6 small reps/week + 1 public piece/week; MIRROR runs one exposure/week.
- **Gate to enter Phase 2:** 60 public pieces (URLs), 30+ commits on ≥2 public repos with real
  READMEs, first revenue > $0 OR 10 logged pitches with named responses, exam grades not dropped.
- **Metric that proves it:** URLs that resolve + a stranger's written comment on one artifact.
- **Fail handling:** 2-week repair, no new topics.

### PHASE 2 (Months 4–6) — Real stakes
- **Goal:** first paid work or a merged contribution; the first client/customer-facing artifact;
  first ML mini-project with a real dataset; first serious public presence (the build log is
  weekly and consistent by now).
- **Track:** 40% money skill (one offer, pitches, 5/wk), 25% design delivery, 25% AI/ML, 10% body.
- **Gate to enter Phase 3:** $100+ month revenue **or** a merged PR + 3 client deliverables; 20
  strangers have received a pitch; 1 ML repo with README and results; D-track ≥80%.
- **Metric that proves it:** money in an account from someone else, or a maintainer's "merged".

### PHASE 3 (Months 7–9) — Leverage
- **Goal:** skills multiply — sell packages, contribute, teach publicly; one referral conversation
  per month with a person who can hire (maintainers, freelancers, alumni); prices rise with each
  third client.
- **Gate to enter Phase 4:** $300+/month sustained 2 months; ≥3 documented referrals or
  interviews; 1 open-source contribution merged; portfolio has 3 deep pieces, not 30 shallow ones.
- **Metric that proves it:** repeat clients and inbound requests arriving unasked.

### PHASE 4 (Months 10–12) — Proof of concept
- **Goal:** the smallest real thing built on his demonstrated edge — waitlist + landing page and
  real users, or 5 paying micro-clients; the AI capstone that serves his own business or a public
  demo; every artifact polished and READMEs recruiter-grade.
- **Gate out of the year:** the month-12 review, with the full DB behind it.

### What must be true at 12 months (the pass condition)
```
[x] a degree still intact (exams sacrificed, not flunked)
[x] ≥3 showcase artifacts that a stranger can open and understand in 60 seconds each
[x] 2+ public code repos with READMEs a hiring manager would actually read
[x] ≥1 external validation from someone with no reason to be kind (merged PR, paying client,
    or a referral that became an interview)
[x] $500–800/month demonstrated for at least 2 consecutive months (first revenue by month 3)
[x] a public record of ~52 build-log posts — proof he finishes things
[x] a network that did not exist on day 0: 5+ named people in his field who know his work
[x] a system that ran for 50+ of 52 weeks — because the OS is the actual product of the year
```
The last line is the one to write on the wall. The skills are the output of the loop; the loop is
the skill.

---

## 8. What to build this month, in this order (minimum viable OS)
1. `profile.db`: goals, fears verbatim, environment map, honest free-hours baseline, stakes.
2. The five gates as a CLI script + one plain-text screen each (no Streamlit until the loop runs
   30 days; per the earlier blueprint, Streamlit is a v1.5 upgrade and itself a portfolio piece).
3. Evidence directory + a `git init`-ed journal folder; commit SHAs are his witness.
4. The Sunday board review prompt that injects the shared context block from `02-PERSONAS.md`
   and emits one decision + one change.
5. The 90-day arc printed and pinned. The system exists the day these five exist.

**Final rule of this document: if the OS ever costs more time than the work it protects, the OS
is wrong and gets cut, not the work.**
