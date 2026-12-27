import type { BossState, PipelineStage } from "./types";

/** The dashboard, pipeline page and UI all need one normalised stage list. */
export function pipelineStages(state: BossState): PipelineStage[] {
  const p = state.pipeline as unknown as { stages?: PipelineStage[] };
  if (Array.isArray(p?.stages)) return p.stages;
  const map =
    (state as unknown as { pipeline_state?: Record<string, { ok: boolean; at: string; note: string }> })
      .pipeline_state ??
    (p as Record<string, { ok: boolean; at: string; note: string }> | undefined);
  const src: Record<string, { ok: boolean; at: string; note: string }> = map ?? {};
  const labels: Record<string, string> = {
    sync: "SYNC",
    plan: "PLAN",
    reps: "REPS",
    review: "REVIEW",
    memory: "MEMORY",
    week: "WEEK",
  };
  return Object.entries(labels).map(([k, label]) => ({
    key: k,
    label,
    ok: Boolean(src[k]?.ok),
    at: src[k]?.at ?? "",
    note: src[k]?.note ?? "",
    desc: gateNote(k),
  }));
}

/** Short "things that must be true" summary for the top of the pipeline page. */
export function gateNote(key: string): string {
  switch (key) {
    case "sync":
      return "enter your timetable manually — Google sync planned";
    case "plan":
      return "DRILL wrote today's brief";
    case "reps":
      return "reps logged (his job, not the agent's)";
    case "review":
      return "MIRROR scored the day against the plan";
    case "memory":
      return "durable facts recorded from your conversations";
    case "week":
      return "Board reviews the calendar week from recorded evidence";
    default:
      return "";
  }
}
