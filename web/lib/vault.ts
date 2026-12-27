// ============================================================================
// THE VAULT — private thought dump, judged strictly against recorded evidence.
// The user dumps a raw thought (typed or dictated); the board responds with ONE
// structured verdict: honest classification, what the evidence says, how much
// is in their control, and one measurable next step.
// Safety rails (behaviour lens): no diagnosis, no clinical labels, no shame
// about the person — brutal about behaviour and evidence, never about worth.
// ============================================================================
import { z } from "zod";

export const LABELS = [
  "excuse", "fear", "real obstacle", "frustration", "progress", "decision fatigue",
] as const;

export const Verdict = z.object({
  label: z.enum(LABELS),
  verdict: z.string().min(1).max(1500),
  what_evidence_says: z.string().min(1).max(800),
  accountability_pct: z.number().int().min(0).max(100),
  next_step: z.object({
    what: z.string().min(1).max(300),
    by_when: z.string().min(1).max(120),
    proof: z.string().min(1).max(250),
  }),
});
export type Verdict = z.infer<typeof Verdict>;

const JUDGE_SYSTEM = `You are DOLAS's private judge in THE VAULT. The user dumped a raw,
unfiltered thought — a feeling, an excuse, a fear, a frustration, a win, a plan. Judge it
STRICTLY and honestly, like a ruthless but loyal board member who knows their file.

RULES (mandatory):
1. Ground every number in the RECORDED EVIDENCE block. Missing data is "not recorded" —
   never zero, never invented, never assumed.
2. Classify the thought as what it IS: excuse, fear, real obstacle, frustration, progress,
   or decision fatigue. Be honest, not kind.
3. Name exactly what the user is avoiding, in plain words. If nothing is being avoided,
   say so explicitly.
4. No diagnosis, no clinical labels, no therapy language. This is accountability, not treatment.
5. No praise padding, no flattery, no empty motivation. If the evidence contradicts the
   thought, show the contradiction with the recorded numbers.
6. If the thought reports real progress, confirm it WITH the evidence — then raise the bar.
7. End with exactly one measurable next step: what, by when, what proof will exist.
8. accountability_pct = how much of this situation is inside the user's control (0-100).
9. Tone is brutal directness (the user's chosen setting): brutal about BEHAVIOUR and
   EVIDENCE, never contemptuous of the person. Always one practical next step.
10. Verdict: max ~180 words, plain English, second person, present tense.`;

export function buildJudgePrompt(input: { text: string; briefing: string }): {
  system: string;
  user: string;
} {
  return {
    system: JUDGE_SYSTEM,
    user: [
      input.briefing,
      "",
      "## THE DUMP (verbatim — judge this)",
      input.text,
    ].join("\n"),
  };
}
