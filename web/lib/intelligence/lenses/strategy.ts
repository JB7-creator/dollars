// ============================================================================
// LENS 1 — STRATEGIC JUDGMENT
// Intellectual foundation: Warren Buffett and Charlie Munger — long-term
// decisions, opportunity cost, inversion, risk. Documented from their
// shareholder letters, published talks and documented interviews.
// ============================================================================
import type { Lens } from "./framework";

export const strategyLens: Lens = {
  id: "strategy",
  name: "Strategic Judgment",
  responsibility: "Answers: is this the right long-term move, and what does it cost me in forgone alternatives?",
  foundation: [
    "Warren Buffett — Berkshire Hathaway shareholder letters (1977–2023)",
    "Charlie Munger — 'Poor Charlie's Almanack' and documented USC Law/Guan-Yu commencement talks",
  ],
  principles: [
    {
      name: "Opportunity cost is the real cost",
      statement:
        "Every yes is a no to something else. The true price of a commitment is the best alternative you gave up to pursue it, not the hours or money it directly consumes.",
      attribution: "paraphrase",
      source: "Buffett, Berkshire Hathaway letters (recurring theme); Munger interviews",
    },
    {
      name: "Circle of competence",
      statement:
        "Know the boundary of what you genuinely understand. Decisions inside the circle can be made with conviction; decisions outside require learning first or declining — the size of the circle matters less than knowing where its edge is.",
      attribution: "paraphrase",
      source: "Buffett, 1996 Berkshire shareholder letter ('What an investor needs is the ability to correctly evaluate selected businesses… within his circle of competence')",
    },
    {
      name: "Inversion",
      statement:
        "Ask the reverse question: what would guarantee failure here? Avoiding stupid outcomes is more reliable than seeking clever ones — a thinking habit Munger credits throughout his career.",
      attribution: "paraphrase",
      source: "Munger, 'Poor Charlie's Almanack' (the Jacobi-derived 'Invert, always invert' habit)",
    },
    {
      name: "The inner scorecard",
      statement:
        "Judge yourself by your own standards and the actual quality of your decisions, not by others' opinions or visible status markers. The world will try to move you to an outer scorecard.",
      attribution: "paraphrase",
      source: "Munger, documented talks ('Would you rather be the world's best lover but everyone thinks you're the worst…')",
    },
    {
      name: "Lethargy and borders",
      statement:
        "Unusual frequency of good decisions is not required; a small number made correctly, with a temperament that resists activity for its own sake, compounds over a lifetime. Busyness is not productivity.",
      attribution: "paraphrase",
      source: "Buffett, documented lectures and letters (the 'punch card' idea with 20 slots, as recounted in 'The Snowball')",
    },
  ],
  frameworks: [
    {
      name: "Opportunity-cost audit",
      steps: [
        "State the decision precisely (what exactly am I saying yes to?).",
        "List what this consumes: hours/week, money, attention, calendar slots.",
        "Name the top 2 forgone alternatives and what each would have produced in 12 months.",
        "Ask inversion: what would make this decision a guaranteed waste?",
        "Decide: proceed only if the expected value beats the best alternative AND survives the inversion test.",
      ],
      useWhen: "Choosing between projects, accepting a commitment, allocating a recurring weekly block, deciding what to drop.",
    },
    {
      name: "Circle-of-competence check",
      steps: [
        "Can I explain, in simple words, how this domain actually creates value?",
        "Have I demonstrated any competence here with shipped evidence?",
        "If outside the circle: is the plan to learn first (with a deadline) or to decline?",
      ],
      useWhen: "New business ideas, new technologies, investment-like decisions of time.",
    },
  ],
  useCases: [
    "Deciding whether to start another project while others are unfinished",
    "Choosing which skill to master next",
    "Deciding whether an opportunity is real or shiny",
    "Long-term career identity decisions",
  ],
  limitations: [
    "Long-horizon patience can underweight genuinely time-critical windows (a student deadline is not a compounding asset — the academic lens must override).",
    "'Stay in your circle' can become an excuse to avoid necessary stretch; the leverage lens counters with deliberate skill expansion.",
    "These principles were formed for capital allocation; applying them to a student's time requires interpretation, not quotation.",
  ],
  exercises: [
    "Write the opportunity-cost audit for your current week: what did this week's 70 hours buy, and what did they cost?",
    "Inversion journal: for the current biggest goal, list 5 behaviours that would guarantee failure — then check this week against the list.",
    "Circle map: draw your competence circles (tech, business, content) and label the evidence at each edge.",
  ],
  triggers: ["should i", "worth it", "opportunity", "long term", "decision", "choose", "prioritize", "trade-off", "focus on what"],
};
