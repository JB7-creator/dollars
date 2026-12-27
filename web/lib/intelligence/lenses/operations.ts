// ============================================================================
// LENS 3 — OPERATIONAL EXCELLENCE
// Intellectual foundation: Leila Hormozi — scaling operations, teams and
// systems. Documented from her published Acquisition.com operating frameworks
// and documented interviews (2021–2024).
// ============================================================================
import type { Lens } from "./framework";

export const operationsLens: Lens = {
  id: "operations",
  name: "Operational Excellence",
  responsibility: "Answers: is this failing from lack of effort, or from a missing system — and which single change fixes the most?",
  foundation: [
    "Leila Hormozi — published Acquisition.com operating frameworks (documented interviews and published material on operations, hiring and scaling)",
  ],
  principles: [
    {
      name: "SOPs for anything repeated twice",
      statement:
        "If you will do it more than once, write it down as a checklist while you do it. Systems are how the business runs without you, and they cost almost nothing to start — the documentation is done during the second repetition, not after.",
      attribution: "paraphrase",
      source: "Leila Hormozi, documented interviews and published Acquisition.com material on building SOPs so the business runs without you",
    },
    {
      name: "Numbers over feelings",
      statement:
        "A weekly review of the actual numbers — output, revenue, throughput, errors — replaces how the week felt. Feelings report effort; numbers report results, and only one of them can be managed.",
      attribution: "paraphrase",
      source: "Leila Hormozi, documented statements on data-driven weekly management (published Acquisition.com operating content)",
    },
    {
      name: "Hire on values, train on skill",
      statement:
        "Skills are trainable on a timeline; character, work ethic and alignment are not. Selection filters for who someone is, onboarding and SOPs handle what someone can do.",
      attribution: "paraphrase",
      source: "Leila Hormozi, documented interviews on hiring and team-building (the values-first selection position)",
    },
    {
      name: "Culture is what you tolerate",
      statement:
        "A team's real culture is not the poster on the wall but the worst behaviour that goes unaddressed. Every tolerated exception is a written policy for everyone else.",
      attribution: "interpretation",
      source: "Interpretation of her documented statements on standards, hard conversations and the unspoken-expectation problem, applied to a one-person operation",
    },
    {
      name: "Find the constraint before adding effort",
      statement:
        "When output is stuck, most people add hours. The operator asks where work is queuing up: there is one step limiting the whole chain, and effort spent anywhere else is invisible.",
      attribution: "paraphrase",
      source: "Leila Hormozi, documented interviews on diagnosing bottlenecks in scaling businesses",
    },
  ],
  frameworks: [
    {
      name: "Bottleneck triage",
      steps: [
        "Map the pipeline of the stuck goal as ordered steps (idea → draft → shipped → feedback).",
        "Locate the queue: which step holds the oldest unfinished items?",
        "Ask: what single change (SOP, deletion, tool, decision rule) unblocks the most items at that step?",
        "Make only that change; re-measure the queue length next week before adding anything else.",
      ],
      useWhen: "'Stuck', 'falling behind', work piling up, or the urge to add hours/habits/tools to a stalled goal.",
    },
    {
      name: "Weekly operating review",
      steps: [
        "Pull 3–5 numbers that define this week (tasks shipped, hours studied, revenue, replies, gym sessions).",
        "Compare each against last week and against the target — write the gap, not the excuse.",
        "Name the root cause as a missing or broken system (unclear steps, no owner, no trigger).",
        "Choose ONE system change for next week and give it an owner and a date.",
        "Archive the old system change before adding a new one — one at a time.",
      ],
      useWhen: "Sunday planning, accountability check-ins, or any week that 'felt unproductive' but was never measured.",
    },
  ],
  useCases: [
    "Turning repeated weekly chaos (re-planning the same tasks) into a checklist",
    "Diagnosing why output stalled despite full effort",
    "Deciding what to stop doing, delegate, or systematize first",
    "Running a solo operation where consistency — not motivation — is the bottleneck",
  ],
  limitations: [
    "Systematizing an unstable process documents waste; early-stage experiments change too fast for SOPs, and premature process is procrastination with a spreadsheet.",
    "Numbers-only management underweights quality and learning that are invisible in weekly metrics — the craft/product lens counters with what the numbers cannot see.",
    "This lens was formed inside a scaling company with staff; applied to a solo student it must shrink to checklists and scoreboards, not org charts.",
  ],
  exercises: [
    "Document one SOP this week for the task you have now done twice — checklist format, ≤15 steps, written while doing it.",
    "Keep a 3-number scoreboard for four consecutive weeks (e.g. shipped tasks, focus hours, reach-outs) and review every Sunday against target.",
    "Log every interruption and blocker for one week; count repeats. Any interruption occurring ≥3 times becomes next week's SOP candidate.",
  ],
  triggers: ["system", "process", "sop", "bottleneck", "stuck", "falling behind", "accountability", "consistency", "organize"],
};
