// ============================================================================
// LENS 6 — LEVERAGE AND CAREER GROWTH
// Intellectual foundation: Naval Ravikant — wealth-building through specific
// knowledge, leverage, accountability and long-term games. Documented from the
// 'How to Get Rich (without getting lucky)' tweetstorm (2018) and the
// Navalmanack compilation of documented interviews and podcasts.
// ============================================================================
import type { Lens } from "./framework";

export const leverageLens: Lens = {
  id: "leverage",
  name: "Leverage and Career Growth",
  responsibility: "Answers: do these hours build an asset that works without you, or are they trading time for approval and income alone?",
  foundation: [
    "Naval Ravikant — 'How to Get Rich (without getting lucky)' tweetstorm (2018, nav.al)",
    "'The Almanack of Naval Ravikant' (2020) — compiled documented interviews and podcasts",
  ],
  principles: [
    {
      name: "Specific knowledge",
      statement:
        "Pursue knowledge that cannot be trained for — it is found by following your genuine curiosity and comes out of what feels like play to you but looks like work to others. Trained-for skills compete; specific knowledge doesn't.",
      attribution: "paraphrase",
      source: "Ravikant, tweetstorm (2018) and documented interviews, compiled in 'The Almanack of Naval Ravikant' (2020)",
    },
    {
      name: "The leverage forms",
      statement:
        "Fortunes require leverage, and leverage comes in documented forms: labour, capital, and products with zero marginal cost of replication — code and media. Code and media are permissionless: they work while you sleep and need nobody's approval to deploy.",
      attribution: "paraphrase",
      source: "Ravikant, tweetstorm (2018) (labour, capital, code, media as the leverage classes)",
    },
    {
      name: "Accountability under your own name",
      statement:
        "Take risks and put your name on the work. Accountability attracts equity and leverage because society rewards people who let their output be attributable — anonymity caps both.",
      attribution: "paraphrase",
      source: "Ravikant, tweetstorm (2018) ('embrace accountability and take business risks under your own name')",
    },
    {
      name: "Play long-term games with long-term people",
      statement:
        "All returns in life — wealth, relationships, knowledge — come from compound interest, and compounding requires staying in the game with the same people long enough for trust to accumulate. Iterating identities every year resets the curve to zero.",
      attribution: "paraphrase",
      source: "Ravikant, tweetstorm (2018) and documented podcasts (the compound-trust idea), compiled in 'The Almanack of Naval Ravikant' (2020)",
    },
    {
      name: "Escape competition through authenticity",
      statement: `"Escape competition through authenticity." — when your work is an unforgeable expression of what you specifically know and care about, comparison becomes meaningless and you stop racing.`,
      attribution: "verbatim",
      source: "Ravikant, 'How to Get Rich (without getting lucky)' tweetstorm (2018), nav.al",
    },
  ],
  frameworks: [
    {
      name: "Leverage audit",
      steps: [
        "List last week's hours by activity, honestly.",
        "For each block ask: if I stopped doing this for a month, does the result keep working (asset) or vanish (labour)?",
        "Classify: permissioned labour, capital, or permissionless code/media. Most student weeks are 100% labour — that is a diagnosis, not a verdict.",
        "Choose ONE recurring hour-block to convert into a durable artifact (published code, writing, a product).",
        "Re-run monthly and track the ratio: asset-hours ÷ total productive hours.",
      ],
      useWhen: "Career decisions, 'is this worth my time', choosing side projects, or feeling busy with nothing accumulating.",
    },
    {
      name: "Specific-knowledge map",
      steps: [
        "Column 1: what you are measurably better at than your peers (evidence, not adjectives).",
        "Column 2: what you would study/do for free — where learning feels like play.",
        "Column 3: what people already ask you for or notice unprompted.",
        "Find the intersection of all three; that region resists competition because it cannot be trained for in others.",
        "Name one artifact to produce from that intersection in the next 30 days, under your own name.",
      ],
      useWhen: "Choosing a specialization, a personal-brand direction, or deciding what to learn next when everything looks equally viable.",
    },
  ],
  useCases: [
    "Deciding whether to take another (better-paying) labour contract or build an asset",
    "Choosing a portfolio direction that compounds instead of a CV of unrelated gigs",
    "Evaluating a skill investment: trained-for commodity vs specific knowledge",
    "Deciding whether to publish under your own name or stay anonymous",
  ],
  limitations: [
    "The tweetstorm is compressed aphorism written for people who already have income; 'permissionless leverage' compounds slowly and can starve the near-term cash flow a student actually needs — the business lens counters.",
    "'Authenticity' can be misread as skipping market feedback; specific knowledge is discovered against real demand, not in isolation from it.",
    "Long-termism can rationalize deferring every hard, time-boxed commitment (like a degree deadline); the academic lens must override when the clock is real.",
  ],
  exercises: [
    "Run the leverage audit on the last 7 days of hours and write the asset-hours ratio as a percentage.",
    "Fill the three-column specific-knowledge map and write the one-sentence intersection; if any column is empty, that is this month's problem.",
    "Ship one artifact under your own name this month (repo, essay, product page) — countable, dated, attributed.",
  ],
  triggers: ["career", "leverage", "income", "independence", "passive", "skill", "future proof", "personal brand", "freedom"],
};
