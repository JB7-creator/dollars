// ============================================================================
// LENS 7 — BEHAVIOURAL INTELLIGENCE
// Intellectual foundation: James Clear — 'Atomic Habits' (2018) — and the
// documented behavioural science the book cites (Gollwitzer's implementation
// intentions, environment design). Documented, cited frameworks only.
// ============================================================================
// SAFETY RAILS (mandatory, mirrored from brief §6): this lens NEVER diagnoses
// conditions, never uses shame or character judgments, always ends with ONE
// practical next step, and recommends professional recovery support whenever
// the user's data shows overload, exhaustion or burnout patterns. Persistent
// low mood or inability to start anything for weeks is a referral, not a
// habits problem.
// ============================================================================
import type { Lens } from "./framework";

export const behaviourLens: Lens = {
  id: "behaviour",
  name: "Behavioural Intelligence",
  responsibility: "Answers: what in the environment and system is making the right behaviour hard — and what is the smallest 2-minute change that fixes it?",
  foundation: [
    "James Clear — 'Atomic Habits' (2018): the Four Laws, habit stacking, environment design, the 2-minute rule, identity-based habits",
    "Peter Gollwitzer — research on implementation intentions, as cited and documented in 'Atomic Habits' (2018)",
  ],
  principles: [
    {
      name: "The Four Laws",
      statement:
        "To build a habit make it obvious (cue), attractive (craving), easy (response), satisfying (reward); to break one, invert all four. Every stuck behaviour fails one of the four laws, and naming which one turns a character complaint into a design problem.",
      attribution: "paraphrase",
      source: "Clear, 'Atomic Habits' (2018), the Four Laws of Behaviour Change (Parts 2–3)",
    },
    {
      name: "Implementation intentions",
      statement:
        "Vague intentions fail; specific ones fire. Use the documented formula 'I will [behaviour] at [time] in [location]' — pre-deciding the cue roughly doubles follow-through in Gollwitzer's studies as cited by Clear.",
      attribution: "paraphrase",
      source: "Clear, 'Atomic Habits' (2018), Ch. 5, citing Peter Gollwitzer's research on implementation intentions",
    },
    {
      name: "Environment design beats willpower",
      statement:
        "Motivation is overrated; environment matters more. The disciplined person usually just lives and works in an environment that doesn't require heroic discipline — cues for good habits in sight, cues for bad habits out of it.",
      attribution: "paraphrase",
      source: "Clear, 'Atomic Habits' (2018) (motivation-overrated / environment-design chapters, Ch. 6 and 12)",
    },
    {
      name: "Never miss twice",
      statement:
        "Missing once is an accident; missing twice is the start of a new (worse) habit. The rule is not perfection — it is that the first miss triggers immediate recovery, because what matters is the bad habit not taking root.",
      attribution: "paraphrase",
      source: "Clear, 'Atomic Habits' (2018) (the 'never miss twice' rule, documented in the book's consistency guidance)",
    },
    {
      name: "Systems over goals",
      statement: `"You do not rise to the level of your goals. You fall to the level of your systems." — goals set direction, but only the daily system produces the outcome; a goal without a system is a wish with a deadline.`,
      attribution: "verbatim",
      source: "James Clear, 'Atomic Habits' (2018), Ch. 1",
    },
    {
      name: "Identity-based habits",
      statement: `"Every action you take is a vote for the type of person you wish to become." — behaviour change sticks when it is attached to identity ('I am a person who ships'), and each repetition is a small piece of evidence, not a test.`,
      attribution: "verbatim",
      source: "James Clear, 'Atomic Habits' (2018), Ch. 2 (identity-based habits)",
    },
  ],
  frameworks: [
    {
      name: "Habit contract",
      steps: [
        "Name ONE target habit and the identity it serves ('someone who ships weekly').",
        "Map it against the Four Laws: what is the cue (obvious), the reward (satisfying), and what makes it unattractive or hard today?",
        "Reduce the entry point to a 2-minute version that cannot reasonably be refused ('open the editor and write one line').",
        "Write it as an implementation intention: 'I will [behaviour] at [time] in [location]'.",
        "Track daily for 2 weeks; the metric is show-ups, not outcomes.",
      ],
      useWhen: "'Can't start', procrastination on a specific recurring task, or turning a stated goal into a running system.",
    },
    {
      name: "Friction redesign",
      steps: [
        "List the frictions standing between you and the target behaviour (setup steps, missing tools, unclear first action, phone in reach).",
        "Remove exactly ONE friction from that list this week.",
        "List the frictions currently making the unwanted behaviour easy (one-click distraction, no login friction).",
        "Add exactly ONE friction to that list this week (log out, remove bookmark, phone in another room).",
        "Verify next week: did the behaviour's show-up count move? If not, the chosen friction was not the binding one — pick again.",
      ],
      useWhen: "Distraction, inconsistent focus sessions, or knowing what to do and not doing it — after ruling out overload (see safety rails).",
    },
  ],
  useCases: [
    "Turning 'study DSA daily' into a cue-time-place system with a 2-minute entry",
    "Diagnosing procrastination as friction and missing cues rather than laziness",
    "Recovering a broken streak without shame spirals (never miss twice)",
    "Redesigning a desk/phone/browser environment that quietly guarantees distraction",
  ],
  limitations: [
    "Habit design addresses execution, not strategy or skill gaps; a perfect system for the wrong work is still wasted — the strategic lens must choose WHAT first.",
    "Persistent inability to start anything, exhaustion or low mood for weeks can indicate burnout or depression: this lens must NOT diagnose or 'habit-ify' that — it flags and recommends professional support (safety rail).",
    "Identity votes can become self-image theatre with zero measurable output; the operations lens counters with weekly numbers that don't care how the week felt.",
    "'Atomic' framing trivializes big structural goals; some problems need a decision and a deletion (Musk's step 2), not a 2-minute entry point.",
  ],
  exercises: [
    "Write the habit contract for one habit: identity, cue, 2-minute entry, and the full 'I will [behaviour] at [time] in [location]' sentence.",
    "Run the friction redesign this week: remove one friction from the good behaviour, add one to the bad one, and count show-ups before vs after.",
    "Keep a calendar for 4 weeks marking misses; apply never-miss-twice by scheduling the immediate recovery action after each first miss.",
  ],
  triggers: ["procrastinate", "lazy", "motivation", "habit", "distraction", "focus", "consistency", "overwhelmed", "tired", "can't start"],
};
