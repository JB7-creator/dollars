import { NextResponse } from "next/server";
import { ask, harvestFacts } from "@/lib/brain";
import {
  loadProfile, listMemories, listTurns, logTurn, addMemory, listProjects, stateSnapshot,
} from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const { persona, message, context } = await req.json();
    if (!persona || !message) {
      return NextResponse.json({ error: "persona and message required" }, { status: 400 });
    }

    const [profile, memories, turns] = await Promise.all([
      loadProfile(),
      listMemories(24),
      listTurns(6),
    ]);
    const [state, projects] = await Promise.all([stateSnapshot(), listProjects()]);

    // Rolling context the board always sees: his numbers, his exams, his distractions.
    const live = [
      `## LIVE CONTEXT (numbers only - cite these, never invent)`,
      `Blocks this week: ${state.kpi.executed_blocks}/${state.kpi.planned_blocks} (${state.kpi.week_execution_pct}%)`,
      `Streak: ${state.kpi.streak} days | reps this week: ${state.kpi.reps_total} (${JSON.stringify(state.kpi.reps_by_track)})`,
      `Study minutes last 14 days: ${state.study.reduce((s, x) => s + x.minutes, 0)}`,
      `Distractions logged last 30 days: ${state.distractions.length}`,
      `Exam situation: ${profile.exam_note || "not recorded"}`,
      "".trim(),
    ].join("\n");

    const mergedContext = [live, context ?? ""].filter(Boolean).join("\n\n---\n\n");

    const result = await ask({
      persona: String(persona),
      message: String(message),
      profile,
      context: mergedContext,
      memories: memories.map((m) => m.text),
      recentTurns: turns,
      projects,
    });

    // persist the turn, then harvest durable facts (never blocks the reply)
    await logTurn(persona, String(message), result.answer);
    harvestFacts(String(message), result.answer).then(async (facts) => {
      for (const f of facts) {
        try {
          await addMemory(f.kind, f.fact);
        } catch {
          /* memory write failure must never break a reply */
        }
      }
    }).catch(() => {});

    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
