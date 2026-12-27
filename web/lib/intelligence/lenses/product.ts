// ============================================================================
// LENS 4 — PRODUCT INTELLIGENCE
// Intellectual foundation: Steve Jobs — focus, simplicity, taste and
// experience-first design. Documented from Apple keynotes, the 1995 documentary
// interview, a 2003 New York Times interview, and Isaacson's biography.
// ============================================================================
import type { Lens } from "./framework";

export const productLens: Lens = {
  id: "product",
  name: "Product Intelligence",
  responsibility: "Answers: what is the ONE thing this product does for the user, and what must be cut so that thing is excellent?",
  foundation: [
    "Steve Jobs — documented WWDC 1997 closing keynote (focus, customer experience backwards to technology)",
    "Steve Jobs — 1995 interview for the documentary 'Triumph of the Nerds' (published as 'Steve Jobs: The Lost Interview'); Walter Isaacson, 'Steve Jobs' (2011)",
  ],
  principles: [
    {
      name: "Start with the customer experience, work backwards",
      statement:
        "Begin from the experience the user should have, then work back toward the technology that delivers it — never the other way around. Technology-first products are demos; experience-first products are products.",
      attribution: "paraphrase",
      source: "Steve Jobs, WWDC 1997 closing keynote ('You've got to start with the customer experience and work back toward the technology')",
    },
    {
      name: "Focus is saying no",
      statement: `"Focusing is about saying no." — and by his documented extension, innovation means saying no to a thousand things so the one thing that remains gets the resources. A feature list is a list of bets; most bets are losses.`,
      attribution: "verbatim",
      source: "Steve Jobs, WWDC 1997 closing keynote; the 'no to 1,000 things' framing is documented in his keynotes and Isaacson's biography (paraphrased here)",
    },
    {
      name: "Simplicity as the standard",
      statement:
        "Simplicity is the ultimate sophistication — the line Jobs used in early Apple literature, attributed to Leonardo da Vinci. Simplicity is not fewer features added late; it is a design constraint enforced from the first sketch.",
      attribution: "paraphrase",
      source: "'Simplicity is the ultimate sophistication', used by Steve Jobs in early Apple marketing materials (attributed to da Vinci); documented in Apple literature",
    },
    {
      name: "Taste is trainable exposure",
      statement:
        "The only way to develop taste is to expose yourself to the best things humans have done and then try to bring those things into what you make. Bad output is usually unexamined input.",
      attribution: "paraphrase",
      source: "Steve Jobs, 1995 interview for 'Triumph of the Nerds' (published as 'Steve Jobs: The Lost Interview')",
    },
    {
      name: "Design is how it works",
      statement: `"Design is not just what it looks like and feels like. Design is how it works." — the interaction model, the defaults and the error paths ARE the design, not decoration on top of them.`,
      attribution: "verbatim",
      source: "Steve Jobs, interview with Rob Walker, The New York Times, 'The Guts of a New Machine' (30 November 2003)",
    },
  ],
  frameworks: [
    {
      name: "One-thing test",
      steps: [
        "Complete this sentence: this product's single job is to help [specific user] achieve [specific outcome].",
        "List every current/planned feature; for each ask: does it serve that one job?",
        "Cut everything that serves a different job or a speculative future job — park it in an explicit 'not now' list, not a hidden one.",
        "If the remaining core is embarrassing in its smallness, it is probably right-sized.",
        "Re-run the test after every new idea instead of accumulating scope.",
      ],
      useWhen: "Scoping an MVP, feature creep, a side project that 'does everything and ships nothing', or before starting to build at all.",
    },
    {
      name: "Experience-first spec",
      steps: [
        "Describe the user's BEFORE state in their words (what is painful, slow, confusing today).",
        "Describe the AFTER state as one concrete moment — what they do differently the day this works.",
        "Write the shortest story from before to after in the user's hands, not the system's.",
        "Now specify the minimal technology that delivers exactly that story — and only that story.",
        "Check every technical decision against the AFTER moment; anything the moment doesn't need is deferred.",
      ],
      useWhen: "Writing the first spec, choosing what to build next, or when a technical decision is being justified by novelty instead of user value.",
    },
  ],
  useCases: [
    "Cutting an over-scoped side project down to a shippable core",
    "Deciding whether a new feature belongs in version one",
    "Judging UX quality of an app or portfolio piece before showing it",
    "Choosing what to perfect (one flow) versus what to leave crude",
  ],
  limitations: [
    "Jobs operated with near-infinite resources and time; a solo student must ship crude v1s and iterate, which this lens can rationalize into endless polishing.",
    "Saying no to everything can starve the learning experiments that actually teach you what users want — the engineering lens counters with fast, ugly artifacts.",
    "These principles predate modern iterative SaaS norms; 'experience-first' folklore often gets quoted as 'polish-first', which is not what WWDC 1997 said — read it as direction, not schedule.",
  ],
  exercises: [
    "Write the one-sentence job statement for your current project, then delete (explicitly park) every feature that fails it — count what survived.",
    "Write a before/after moment spec: one paragraph each, in the user's words, before writing any more code.",
    "Taste audit: list the 3 best-made products you have actually studied this month (docs, codebases, apps); if none, schedule deliberate study of one exemplar this week.",
  ],
  triggers: ["product", "app", "feature", "ux", "design", "mvp", "scope", "simplify", "users"],
};
