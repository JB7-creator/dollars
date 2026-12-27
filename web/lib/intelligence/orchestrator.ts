// ============================================================================
// ORCHESTRATOR — the central intelligence that selects lenses and synthesizes
// ONE coherent recommendation (brief §4). Everyday questions activate 1–2
// lenses; explicit "full board" requests run all seven. The output is a single
// structured decision — never seven conflicting chatbot answers.
// ============================================================================
import { z } from "zod";
import type { Lens } from "./lenses/framework";
import type { Goal, Track } from "../dolas-store";
import type { Profile, Daily, ProjectRow } from "../store";

export type LensSelection = { lens: Lens; score: number; matched: string[] };

/**
 * Deterministic lens selection: keyword scoring against each lens's triggers.
 * No LLM call — selection must be reliable, explainable and free.
 * `full` forces all lenses (a deliberate board review).
 */
export function selectLenses(message: string, all: Lens[], opts?: { full?: boolean; minScore?: number }): LensSelection[] {
  if (opts?.full) return all.map((l) => ({ lens: l, score: 1, matched: [] }));
  const text = message.toLowerCase();
  const out: LensSelection[] = [];
  for (const lens of all) {
    const matched = lens.triggers.filter((t) => text.includes(t));
    if (matched.length) out.push({ lens, score: matched.length, matched });
  }
  const min = opts?.minScore ?? 1;
  const ranked = out.sort((a, b) => b.score - a.score);
  return ranked.filter((r) => r.score >= min).slice(0, 2).length >= 1
    ? ranked.slice(0, 2)
    : ranked.slice(0, 1);
}

/** The compact, honest live-briefing the synthesis call receives. */
export function assembleBriefing(input: {
  profile: Profile;
  kpis: {
    week_execution_pct: number; planned_blocks: number; executed_blocks: number;
    today_planned: number; today_executed: number; streak: number; reps_total: number;
    revenue_week: number; revenue_total: number;
  };
  goals: Goal[];
  tracks: Track[];
  projects: ProjectRow[];
  daily: Daily[];
}): string {
  const lines: string[] = [];
  lines.push("## RECORDED EVIDENCE (computed from the database — cite these, never invent numbers)");
  lines.push(
    `This week: ${input.kpis.executed_blocks}/${input.kpis.planned_blocks} blocks executed (${input.kpis.week_execution_pct}%). ` +
    `Today: ${input.kpis.today_executed}/${input.kpis.today_planned}. Streak: ${input.kpis.streak} days. ` +
    `Reps this week: ${input.kpis.reps_total}. ` +
    `Revenue recorded — week: $${input.kpis.revenue_week}, all-time: $${input.kpis.revenue_total} (manually reported).`,
  );
  const annual = input.goals.filter((g) => g.horizon === "annual" && g.status === "active");
  if (annual.length) {
    lines.push("## DIRECTION (active annual goals)");
    for (const g of annual) {
      const kids = input.goals.filter((k) => k.parent_id === g.id && k.status === "active");
      lines.push(
        `- ${g.title}${g.measurable_outcome ? ` — target: ${g.measurable_outcome}` : ""}` +
        `${g.deadline ? ` — due ${g.deadline}` : ""} (progress ${g.progress}%)` +
        (kids.length ? ` — active children: ${kids.map((k) => `${k.horizon} "${k.title}"`).join(", ")}` : ""),
      );
    }
  } else {
    lines.push("## DIRECTION — no active goals recorded yet.");
  }
  if (input.tracks.length) {
    lines.push("## DEVELOPMENT TRACKS");
    for (const t of input.tracks) {
      lines.push(`- ${t.name} (priority ${t.priority}, ${t.time_budget_hours_week}h/week budget): ${t.long_term_objective || "no stated objective"}`);
    }
  }
  if (input.projects.length) {
    lines.push("## PROJECTS (evidence, not intentions)");
    for (const p of input.projects) {
      lines.push(`- ${p.name} [${p.status}]${p.users ? ` — ${p.users} users` : ""}${p.evidence ? ` — evidence: ${p.evidence}` : ""}`);
    }
  }
  return lines.join("\n");
}

export const Synthesis = z.object({
  headline: z.string().max(200),
  decision: z.string().max(2000),
  reasoning: z.string().max(4000),
  lens_notes: z.array(z.object({
    lens_id: z.string().max(40),
    contribution: z.string().max(800),
    principle_used: z.string().max(200),
    attribution: z.enum(["verbatim", "paraphrase", "interpretation"]),
  })).min(1).max(4),
  tradeoffs: z.string().max(1500),
  next_step: z.object({
    what: z.string().max(400),
    by_when: z.string().max(120),
    proof: z.string().max(300),
  }),
  evidence_labels: z.array(z.object({
    claim: z.string().max(300),
    label: z.enum(["recorded-data", "sourced-principle", "interpretation", "hypothesis"]),
  })).max(8),
  confidence: z.enum(["low", "medium", "high"]),
  would_change_answer: z.string().max(500),
});
export type Synthesis = z.infer<typeof Synthesis>;

const SYNTHESIS_SYSTEM = `You are DOLAS's central intelligence orchestrator. Several specialist lenses have been
selected for this question. You synthesize them into ONE coherent recommendation — never a menu of
conflicting voices, never a persona performance, never imitation of any thinker.

RULES (mandatory):
1. Ground every number in the RECORDED EVIDENCE block. Missing data is "not recorded" — never zero, never invented.
2. Use the selected lenses' principles as reasoning tools. In the lens_notes, name the principle and its
   attribution class honestly (verbatim / paraphrase / interpretation).
3. Weigh the lenses' documented LIMITATIONS seriously — if two lenses conflict, say so explicitly and decide.
4. Produce exactly one decision and one next measurable step (what, by when, what proof).
5. Label every claim type in evidence_labels: recorded-data, sourced-principle, interpretation, or hypothesis.
6. Plain English, second person, present tense. Max ~350 words across decision and reasoning.
7. state confidence and what new information would change the answer.`;

export function buildSynthesisPrompt(input: {
  message: string;
  selections: LensSelection[];
  briefing: string;
}): { system: string; user: string } {
  const lensBlocks = input.selections.map(({ lens, matched }) => {
    const principles = lens.principles
      .map((p) => `- [${p.attribution}] ${p.name}: ${p.statement} (source: ${p.source})`)
      .join("\n");
    const frameworks = lens.frameworks
      .map((f) => `- ${f.name} (use when: ${f.useWhen}):\n  ${f.steps.join(" -> ")}`)
      .join("\n");
    const limits = lens.limitations.map((l) => `- ${l}`).join("\n");
    return [
      `### LENS: ${lens.name} (id: ${lens.id})`,
      `Responsibility: ${lens.responsibility}`,
      matched.length ? `Activated by: ${matched.join(", ")}` : "Activated: full-board request",
      `PRINCIPLES:\n${principles}`,
      `FRAMEWORKS:\n${frameworks}`,
      `LIMITATIONS (weigh these):\n${limits}`,
    ].join("\n");
  });

  return {
    system: SYNTHESIS_SYSTEM,
    user: [
      input.briefing,
      "",
      "## SELECTED LENSES",
      lensBlocks.join("\n\n"),
      "",
      `## THE QUESTION`,
      input.message,
    ].join("\n"),
  };
}
