// ============================================================================
// LENS 5 — FIRST-PRINCIPLES ENGINEERING
// Intellectual foundation: Elon Musk — the documented 5-step engineering
// algorithm (Everyday Astronaut Starbase tour, 2021) — and Andrej Karpathy —
// documented pedagogy on building fundamentals from scratch in code
// ('Neural Networks: Zero to Hero', 'Software 2.0', 'A Recipe for Training
// Neural Networks').
// ============================================================================
import type { Lens } from "./framework";

export const engineeringLens: Lens = {
  id: "engineering",
  name: "First-Principles Engineering",
  responsibility: "Answers: what is actually required here, what can be deleted, and what is the smallest artifact that proves it works?",
  foundation: [
    "Elon Musk — the 5-step algorithm, documented in the Everyday Astronaut Starbase tour interview (2021)",
    "Andrej Karpathy — 'Neural Networks: Zero to Hero' (2020–2022), 'Software 2.0' (2017), 'A Recipe for Training Neural Networks' (2019)",
  ],
  principles: [
    {
      name: "Question every requirement",
      statement:
        "Each requirement must come with the name of a person who owns it — never a department. An unowned requirement is unprovable, and roughly a tenth of them turn out to be dumb on direct questioning.",
      attribution: "paraphrase",
      source: "Musk, Everyday Astronaut Starbase tour interview (2021), step 1 of the 5-step algorithm",
    },
    {
      name: "Delete, simplify, accelerate — automate last",
      statement:
        "The documented ordering: first delete the part or process (if you never add some back, you deleted too little), then simplify and optimize what remains, then accelerate cycle time, and only then automate. Automating something that should not exist is the classic waste.",
      attribution: "paraphrase",
      source: "Musk, Everyday Astronaut Starbase tour interview (2021), steps 2–5 of the 5-step algorithm",
    },
    {
      name: "Fundamentals first, from scratch in code",
      statement:
        "To actually know a system, build it from scratch — the backpropagation pass, the tokenizer, the parser — in code, small enough to hold in your head. Libraries are for using knowledge; building from scratch is for acquiring it.",
      attribution: "paraphrase",
      source: "Karpathy, 'Neural Networks: Zero to Hero' (2020–2022) — documented pedagogy: micrograd, makemore and GPT built line by line on camera",
    },
    {
      name: "Projects over courses",
      statement:
        "A finished artifact is evidence; a completed course is not. Prefer the smallest project that forces you past the edge of your knowledge over the next structured curriculum — the project generates the questions the course only answers.",
      attribution: "interpretation",
      source: "Interpretation of Karpathy's documented emphasis on building artifacts from scratch (Zero to Hero repos; 'Software 2.0', 2017) applied to a self-taught student's path",
    },
    {
      name: "Tight feedback loops beat big plans",
      statement:
        "Start from the simplest thing that runs end-to-end, then iterate against real failure signals. Fast, ugly, complete cycles compound faster than slow, elegant, incomplete ones — and errors should fail loudly, not silently.",
      attribution: "paraphrase",
      source: "Karpathy, 'A Recipe for Training Neural Networks' (2019) (iterate from a working baseline); Musk's documented 'fail loudly' engineering culture (Starbase interview, 2021)",
    },
  ],
  frameworks: [
    {
      name: "First-principles breakdown",
      steps: [
        "State the problem at the level of fundamental truths: what must physically/logically be true, and what does it actually cost in time, compute or effort?",
        "List every requirement attached to the current plan; assign each a named owner (yours, a course's, a library's, or 'nobody').",
        "Mark requirements with no owner or no reason — delete them on paper before building anything.",
        "Rebuild the solution from only the surviving requirements, using the cheapest components that satisfy the fundamentals.",
        "Compare the rebuilt version's cost/complexity to the original plan; the delta is what convention was charging you.",
      ],
      useWhen: "Architecture decisions, 'we need X technology because everyone uses it', cost blowouts, or any plan built by imitation.",
    },
    {
      name: "Artifact ladder",
      steps: [
        "Define the concept to prove in one falsifiable sentence ('I can make X do Y with Z inputs').",
        "Ladder the artifacts: spreadsheet → pseudo-code → hard-coded script → parameterized script → real component — pick the lowest rung that still proves the sentence.",
        "Constrain it to buildable this week; if it needs a month, it is two rungs too high.",
        "Ship the artifact even if embarrassing; its failures are the syllabus.",
        "Only climb to the next rung when the current one produces a surprise you did not predict.",
      ],
      useWhen: "Learning new technology, deciding where to start, or converting a course/certification impulse into a buildable artifact.",
    },
  ],
  useCases: [
    "Deciding what to actually build first when learning AI/ML or a new stack",
    "Debugging by questioning assumptions instead of adding logging everywhere",
    "Cutting an over-engineered personal project down to what the goal requires",
    "Choosing between another course and a from-scratch build",
  ],
  limitations: [
    "Musk's method assumes the authority to delete requirements and the margin to absorb public failure; a student deleting requirements can delete the assignment's actual spec — verify whose requirement it is first.",
    "First-principles rebuilding is slow and is the WRONG tool for well-solved problems; for settled territory, using maintained libraries is the engineering-correct choice (interpretation of where Karpathy's from-scratch pedagogy applies).",
    "Tight-loop iteration optimizes for speed of learning, not depth of reflection; pure iteration can produce a decade of experience one year repeated — the strategic lens counters.",
  ],
  exercises: [
    "Requirement audit: list every requirement of your current project with a named owner; delete or defer every line owned by 'nobody' — write down the count.",
    "Build the dumbest end-to-end artifact that proves your current concept (one sitting, hard-coded inputs allowed) and ship it to one real user.",
    "Idiot-index a task: compare hours spent on it to the hours its simplest working alternative would take; anything above 5× is an automation candidate — automate LAST.",
  ],
  triggers: ["build", "code", "technical", "learn programming", "ai", "machine learning", "architecture", "debug", "engineering"],
};
