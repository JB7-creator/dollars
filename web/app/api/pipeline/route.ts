import { NextResponse } from "next/server";
import { bossCli } from "@/lib/boss";
import { ask } from "@/lib/brain";
import { supabaseConfigured } from "@/lib/supabase";
import {
  loadProfile, listProjects, listMemories, stateSnapshot, savePlan, markStage,
} from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type Stage = "morning" | "evening" | "week" | "sync" | "plan" | "review" | "reps";

/** Morning gate: DRILL writes today's brief from the live numbers. */
async function tsMorning(): Promise<string> {
  const [profile, state, projects, memories] = await Promise.all([
    loadProfile(), stateSnapshot(), listProjects(), listMemories(24),
  ]);
  const question = `Write today's brief. He has ${state.kpi.planned_blocks} planned and
${state.kpi.executed_blocks} executed blocks this week (${state.kpi.week_execution_pct}%), a
${state.kpi.streak}-day streak, ${state.kpi.reps_total} reps this week, and
${(state.study ?? []).reduce((s, x) => s + x.minutes, 0)} logged study minutes in 14 days.
His one problem: ${profile.one_problem || "NOT SET — ask him to set it"}.
Exam situation: ${profile.exam_note || "not recorded"}.
Give exactly: the one thing that must ship today, the block it goes in, and the number that
proves it happened. Max 8 lines. End with TODAY / THIS WEEK / PRICE OF SKIPPING.`;
  const answer = await ask({
    persona: "drill", message: question, profile, projects,
    memories: memories.map((m) => m.text), maxTokens: 900,
  });
  await savePlan("morning", answer.answer);
  await markStage("plan", true, "DRILL brief written");
  return answer.answer;
}

/** Evening gate: MIRROR scores the day against the plan. */
async function tsEvening(): Promise<string> {
  const [profile, state, projects] = await Promise.all([
    loadProfile(), stateSnapshot(), listProjects(),
  ]);
  const question = `Score today. Planned ${state.kpi.planned_blocks}, executed
${state.kpi.executed_blocks} (${state.kpi.week_execution_pct}%), reps ${state.kpi.reps_total},
distractions logged ${state.distractions.length}, study minutes
${(state.study ?? []).reduce((s, x) => s + x.minutes, 0)}.
Say what was avoided, the cost of the gap in blocks/week, and tomorrow's single block.
Numbers only. Max 8 lines.`;
  const answer = await ask({ persona: "mirror", message: question, profile, projects, maxTokens: 900 });
  await savePlan("evening", answer.answer);
  await markStage("review", true, "MIRROR scored the day");
  return answer.answer;
}

export async function POST(req: Request) {
  try {
    const { stage } = await req.json();
    const key = String(stage) as Stage;
    const allowed: Stage[] = ["morning", "evening", "week", "sync", "plan", "review", "reps"];
    if (!allowed.includes(key)) {
      return NextResponse.json({ error: "unknown stage" }, { status: 400 });
    }

    // Hosted mode: the brain runs here, in TypeScript, against Supabase.
    if (supabaseConfigured) {
      if (key === "morning" || key === "plan") {
        const text = await tsMorning();
        return NextResponse.json({ ok: true, output: text.slice(0, 4000) });
      }
      if (key === "evening" || key === "review") {
        const text = await tsEvening();
        return NextResponse.json({ ok: true, output: text.slice(0, 4000) });
      }
      // reps / week / sync are his job or a scheduled job
      await markStage(key === "reps" ? "reps" : key, key === "reps", "scheduled");
      return NextResponse.json({
        ok: true,
        output: `${key}: handled by the daily loop — log your reps and this gate closes itself.`,
      });
    }

    // Local mode: the Python brain still owns the pipeline.
    const map: Record<string, string[]> = {
      morning: ["pipeline", "morning"],
      evening: ["pipeline", "evening"],
      week: ["pipeline", "week"],
      sync: ["pipeline", "sync"],
      plan: ["pipeline", "plan"],
      review: ["pipeline", "review"],
      reps: ["pipeline", "reps"],
    };
    const out = await bossCli(map[key]);
    return NextResponse.json({ ok: true, output: out.slice(0, 4000) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
