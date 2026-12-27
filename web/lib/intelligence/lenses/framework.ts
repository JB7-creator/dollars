// ============================================================================
// LENS FRAMEWORK — the seven intelligence layers, rebuilt as knowledge-based
// reasoning lenses (brief §4). NOT personas: no imitation, no impersonation —
// documented PRINCIPLES from published material, with sources, use cases,
// limitations, and exercises. The orchestrator selects relevant lenses and
// synthesizes ONE coherent recommendation.
// ============================================================================
// ATTRIBUTION DOCTRINE (from agent-blueprint/06-BOARD-DOCTRINE.md, inherited):
//   VERBATIM      — quoted with a documented source
//   PARAPHRASE    — the principle restated, labelled
//   INTERPRETATION— our application of a principle to this user's situation
//   FORBIDDEN     — invented quotes, statistics, attributions, "MOBS", the
//                   25/5 two-list legend, any fabricated number
// ============================================================================

export type AttributionClass = "verbatim" | "paraphrase" | "interpretation";

export type Principle = {
  /** Short name the orchestrator and LLM can reference. */
  name: string;
  /** The principle, stated precisely. */
  statement: string;
  /** Attribution class per the doctrine. */
  attribution: AttributionClass;
  /** Documented source (book, interview, letter, published talk). */
  source: string;
};

export type DecisionFramework = {
  name: string;
  /** The concrete question sequence / calculation this lens runs. */
  steps: string[];
  /** When this framework is the right tool. */
  useWhen: string;
};

export type Lens = {
  id: string;
  name: string;
  /** One-line: what question this lens answers. */
  responsibility: string;
  /** The documented thinkers this lens draws on (factual, not impersonation). */
  foundation: string[];
  principles: Principle[];
  frameworks: DecisionFramework[];
  /** Where this lens is the RIGHT perspective. */
  useCases: string[];
  /** Mandatory counterarguments — the orchestrator requires them. */
  limitations: string[];
  /** Measurable applications the user can actually do. */
  exercises: string[];
  /** Intent keywords that should activate this lens. */
  triggers: string[];
};

/** Compile-time sanity: every lens must document its limits. */
export function validateLens(l: Lens): string[] {
  const problems: string[] = [];
  if (!l.principles.length) problems.push(`${l.id}: no principles`);
  if (!l.limitations.length) problems.push(`${l.id}: no documented limitations`);
  if (!l.frameworks.length) problems.push(`${l.id}: no decision frameworks`);
  for (const p of l.principles) {
    if (!p.source) problems.push(`${l.id}/${p.name}: principle without a source`);
  }
  return problems;
}
