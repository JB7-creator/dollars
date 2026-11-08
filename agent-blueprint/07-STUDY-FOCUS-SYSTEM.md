# Study & Focus System — the exam sprint for a CS student

> Everything here is implemented on the **Study & Focus** page of the app. This document is the
> reasoning behind it, so the board is not guessing and neither is he.

---

## 1. What actually moves exam marks

Ranked by effect size for a university syllabus. The app is built around the top four.

| # | Technique | What it is | Why it wins | In the app |
|---|---|---|---|---|
| 1 | **Retrieval practice** (testing effect) | Closing the book and answering a question / writing the code from memory | Reconstructing a memory strengthens it far more than re-reading. Roediger & Karpicke's testing-effect result is one of the most replicated findings in learning science | `quality` field on every study block = retrieval questions answered right |
| 2 | **Past papers under time** | Doing the real paper, timed, then marking against the marking scheme | Matches the exam's retrieval demand exactly, and exposes the gaps you hid while "studying" | Logged as `type: past_paper` |
| 3 | **Spaced repetition** | Revisiting a topic just before forgetting it, increasing the interval | The spacing effect is robust for retention at 1 month+ | The board schedules today's subject from the weakest/lowest-confidence list |
| 4 | **Interleaving** | Mixing problem types rather than blocking one type for two hours | Forces discrimination *between* methods, which is what exams test | The study planner rotates subjects instead of running one for days |
| 5 | **Elaboration** | Explaining *why* it works, in his own words, out loud | Converts surface familiarity into transferable understanding | MIRROR's rule: "never accept a self-assessment without a number attached" |
| 6 | **Re-reading / highlighting / watching** | The default student behaviour | Fluent ≠ learned. Feels productive, does nothing | Counted as `study` type, not retrieval — the board names the difference |

**The law the app repeats back to him: time spent is never mastery.** Mastery needs external
evidence: a past-paper mark, a working implementation, an examiner's grade, a third party's
feedback. He asked for exactly this, and the personas are fenced to it.

---

## 2. The 2-week exam sprint (what the morning gate produces)

Inputs: subject list with dates, hours available outside lectures, self-rated confidence 1–5.

**Allocation rule (Codie Sanchez / Buffett hybrid):** weight hours by
`weight × (5 − confidence)` so the weakest subject that matters most gets the most hours. The app
shows this in the Study page, and DRILL states it out loud before the week starts.

**Daily shape that survives a real timetable:**

| Block | Length | Content |
|---|---|---|
| 1 (morning) | 45–60 min | **Retrieval only on the weakest subject.** Blank page: write everything known, then check. |
| 2 (morning) | 60–90 min | Past papers + problem sets on the same subject, timed. |
| 3 (evening) | 45–60 min | Write the ONE weakest topic as an explanation + one working implementation. |
| 4 (flex) | 25 min | Flashcards / spaced repetition on previously covered material. |

**Two hard rules:**
- **No new material in the last 5 days.** Adding concepts inside five days of an exam is
  avoidance dressed as studying. The board says so, in those words.
- **One active subject per day.** Rotating daily beats blocking, and blocking is how he has
  been avoiding the weak subject without noticing.

**Stop conditions** (the board will say these out loud): if a past paper scores under ~40% twice
on the same topic, stop doing whole papers on it and go back to fundamentals for that topic only.
More papers on a broken foundation is procrastination with a pencil.

---

## 3. The distraction attack surface

Each row is a real pattern, the interception the app enforces, and the number that proves it is
working. Every distraction he logs on the Study page gets a minute count and is shown back to him
in the **Cost of Inaction** panel — never hidden, never shamed.

| Distractor | Interception | Proof metric |
|---|---|---|
| **Phone in the room** | Phone physically in another room before the block starts; the app's timer starts only after he names the subject and topic | logged distractions per block (target → 0) |
| **Tutorial hell** (watching instead of building) | Every input must become output within the same week: one file, one note, one commit | artifacts + commits per week |
| **Comparison / YouTube spiral** | Passive consumption capped; content diet logged in CULTIVATOR | passive hours vs build hours |
| **Classmates watching his screen** | Fear-of-audience math: worst case, probability, cost, recovery time, vs the certain cost of zero reps. Then **one exposure rep** per week | exposure reps logged |
| **"Planning" as work** | The board requires an artifact before it accepts a plan: URL, commit, mark, or "NOT RECORDED" | artifacts vs plans written |
| **Self-doubt spiral** | The evidence-based mirror: numbers only, no adjectives. If there is no data yet, "no data yet" *is* the verdict | journal entries with a number attached |
| **Hunger / tiredness** | Fixed sleep/wake and a set start time; the room is a tool, not a place | blocks executed vs planned |
| **Doomscrolling** | Logged with +15 "spiral" button — counted, not moralised | distractions total |

**Implementation intentions**, phrased for the app and for him: each block starts as
*"if I am at my desk at 14:00, then I open the past paper for Algorithms, not my phone."*
The block only counts if a subject and topic were named before the timer started.

---

## 4. Consistency architecture

- **Streak** = consecutive days at ≥60% of planned blocks executed. Today in progress does not
  break it; that is deliberate, so evening reporting never punishes a live day.
- **Never-miss-twice.** One missed day is life. Two in a row triggers the escalation ladder
  below. This is the single most important rule for a student with several competing ambitions.
- **Never zero.** A 15-minute block is a legitimate day. Minimum viable day beats a heroic zero.
- **Streaks are recorded but never the headline metric.** Public artifacts outrank streaks,
  because a streak can be gamed by logging trivial "reps" and an artifact cannot.

**Escalation ladder** when he logs missed blocks:

| Level | Trigger | What the board does |
|---|---|---|
| 1 | 1 missed block | Names it once, sizes tonight's block to the calendar, no lecture. |
| 2 | 2 missed blocks / 2 missed days | STRATEGIST: slash the requirement list. Something else is competing. Say what to freeze. |
| 3 | 3 missed days, or zero execution for 4 days | DRILL: no new work. One 15-minute block tonight. Restart the streak at 1. |
| 4 | A week with no artifacts and no reps | CULTIVATOR: environment audit — people, room, feeds, sleep. Root cause is rarely discipline. |
| 5 | Two consecutive flat weeks | BOARD: maybe the goal is wrong. Kill it cleanly or fix the system — but decide, do not drift. |

---

## 5. Anti-distraction metrics, and their anti-gaming rules

| Metric | Anti-gaming rule |
|---|---|
| Blocks executed / planned | Both come from him; the ratio is what is scored, so inflating `planned` lowers it |
| Retrieval questions answered right | Only meaningful if numbers stay small and honest; the board audits when the total is suspiciously perfect |
| Public artifacts | Must be a URL or a commit hash. No URL = not an artifact |
| Money | Only real paid outcomes. No projections, no "in pipeline" |
| Study minutes | Weighted by `type` — past-paper and retrieval minutes count more than study minutes |
| Distractions | Counted honestly because they are shown next to the gap; hiding them is impossible without hiding the gap |

**Campbell's law is the operating assumption:** the more a metric is trusted, the more it gets
gamed. That is why artifacts outrank hours and the board asks for evidence before it praises.

---

## 6. What the board must never do

- Never call time spent "mastery".
- Never claim progress without an artifact or a number.
- Never write "studies show beginners who…" without naming the study.
- Never turn a distraction count into a character judgement — it is a count, and the fix is
  environmental first.
- Never claim a percentile ("you're in the top 3%"): no population data exists.
- Never prescribe a study plan without knowing the exam dates and his real available hours.
