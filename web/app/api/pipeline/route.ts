import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { ask } from "@/lib/brain";
import { checkRate, recordUsage } from "@/lib/rate-limit";
import {
  loadProfile, listProjects, listMemories, stateSnapshot, savePlan, markStage,
  listScheduleBlocks, repsRange, transcriptCount, listMemories as memories,
} from "@/lib/store";
import { todayKey, calendarWeek } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Stage = "morning" | "evening" | "week" | "sync" | "plan" | "review" | "reps" | "memory";

const Body = z.object({ stage: z.enum(["morning", "evening", "week", "sync", "plan", "review", "reps", "memory"]) }).strict();

/** Morning gate: DRILL writes today's brief from the live numbers. */
async function tsMorning(ctx: Parameters<typeof loadProfile>[0]): Promise<string> {
  const [profile, state, projects, memories] = await Promise.all([
    loadProfile(ctx), stateSnapshot(ctx), listProjects(ctx), listMemories(ctx, 24),
  ]);
  const question = `Write today's brief. Today: ${state.kpi.today_planned} planned blocks so far,
${state.kpi.today_executed} executed. This week: ${state.kpi.planned_blocks} planned /
${state.kpi.executed_blocks} executed (${state.kpi.week_execution_pct}%), a
${state.kpi.streak}-day streak, ${state.kpi.reps_total} reps this week.
His one problem: ${profile.one_problem || "NOT SET — ask him to set it"}.
Exam situation: ${profile.exam_note || "not recorded"}.
Give exactly: the one thing that must ship today, the block it goes in, and the number that
proves it happened. Max 8 lines. End with TODAY / THIS WEEK / PRICE OF SKIPPING.`;
  const answer = await ask({
    persona: "drill", message: question, profile, projects,
    memories: memories.map((m) => m.text), maxTokens: 900,
  });
  await savePlan(ctx, "morning", answer.answer);
  await markStage(ctx, "plan", true, "DRILL brief written");
  return answer.answer;
}

/**
 * Evening gate: MIRROR scores TODAY — not the week (defect: the old prompt fed
 * weekly aggregates into a "score today" question).
 */
async function tsEvening(ctx: Parameters<typeof loadProfile>[0]): Promise<string> {
  const [profile, state, projects, blocks] = await Promise.all([
    loadProfile(ctx), stateSnapshot(ctx), listProjects(ctx), listScheduleBlocks(ctx, todayKey()),
  ]);
  const today = state.kpi;
  const doneBlocks = blocks.filter((b) => b.status === "done").length;
  const question = `Score TODAY (${todayKey()}). Planned blocks today: ${today.today_planned};
executed: ${today.today_executed}. Schedule blocks marked done: ${doneBlocks}/${blocks.length}.
Distractions logged today-window: ${state.distractions.length}.
Context (this week, for trend only): ${today.planned_blocks} planned, ${today.executed_blocks}
executed, ${today.week_execution_pct}% execution, ${today.streak}-day streak.
Say what was avoided TODAY, the cost of the gap in blocks/week, and tomorrow's single block.
Numbers only. Max 8 lines. End with TRUTH / THE ILLUSION / ACTION RIGHT NOW.`;
  const answer = await ask({ persona: "mirror", message: question, profile, projects, maxTokens: 900 });
  await savePlan(ctx, "evening", answer.answer);
  await markStage(ctx, "review", true, "MIRROR scored the day");
  return answer.answer;
}

/**
 * Week gate: the Board reviews the calendar week from recorded evidence only.
 * One synthesis call (fits every host's function ceiling); the multi-lens
 * board review arrives with the Stage 4 orchestrator.
 */
async function tsWeek(ctx: Parameters<typeof loadProfile>[0]): Promise<string> {
  const [profile, state, projects] = await Promise.all([
    loadProfile(ctx), stateSnapshot(ctx), listProjects(ctx),
  ]);
  const week = calendarWeek(todayKey());
  const question = `Weekly board review for ${week.start} to ${week.end} (calendar week).
Recorded evidence: ${state.kpi.executed_blocks}/${state.kpi.planned_blocks} blocks
(${state.kpi.week_execution_pct}%), ${state.kpi.reps_total} reps by track
(${JSON.stringify(state.kpi.reps_by_track)}), ${state.kpi.streak}-day streak,
${state.study_minutes_week} study hours, ${state.distractions_week} distractions,
$${state.kpi.revenue_week} revenue recorded this week (manually reported), ${state.transcript_count} total logged conversations.
Projects: ${projects.map((p) => `${p.name} [${p.status}]`).join(", ") || "none"}.
Answer: 1) What was planned vs what happened. 2) The evidence. 3) What was NOT achieved.
4) The most likely reason. 5) One change for next week. Label every number as recorded data.
Max 12 lines.`;
  const answer = await ask({
    persona: "board", message: question, profile, projects, maxTokens: 1100,
  });
  await savePlan(ctx, "week", answer.answer);
  await markStage(ctx, "week", true, `board review ${week.start}..${week.end}`);
  return answer.answer;
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const key = parsed.data.stage;

    if (key === "morning" || key === "plan") {
      const rate = await checkRate(ctx, "review");
      if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
      const text = await tsMorning(ctx);
      return NextResponse.json({ ok: true, output: text.slice(0, 4000) });
    }
    if (key === "evening" || key === "review") {
      const rate = await checkRate(ctx, "review");
      if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
      const text = await tsEvening(ctx);
      return NextResponse.json({ ok: true, output: text.slice(0, 4000) });
    }
    if (key === "week") {
      const rate = await checkRate(ctx, "review");
      if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
      const text = await tsWeek(ctx);
      return NextResponse.json({ ok: true, output: text.slice(0, 4000) });
    }

    // ---- Evidence-verified gates (was: unconditional green / canned fake — D31) ----
    if (key === "reps") {
      const week = calendarWeek(todayKey());
      const reps = await repsRange(ctx, todayKey(), todayKey());
      const total = Object.values(reps).reduce((a, b) => a + b, 0);
      await markStage(ctx, "reps", total > 0, total > 0 ? `${total} reps recorded today` : "no reps recorded today");
      return NextResponse.json({
        ok: true,
        verified: total > 0,
        output: total > 0
          ? `Gate verified: ${total} reps recorded today.`
          : "Gate NOT passed: zero reps recorded today. Log a rep and run this again.",
      });
    }
    if (key === "memory") {
      const count = (await memories(ctx, 1)).length;
      const turns = await transcriptCount(ctx);
      const ok = count > 0 || turns > 0;
      await markStage(ctx, "memory", ok, ok ? `${count} durable facts, ${turns} logged turns` : "no memories recorded");
      return NextResponse.json({
        ok: true,
        verified: ok,
        output: ok ? `Gate verified: durable memory exists (${count} facts).` : "Gate NOT passed: no durable facts recorded yet.",
      });
    }
    // sync: calendar integration is not implemented in hosted mode yet. Honest.
    if (key === "sync") {
      return NextResponse.json({
        ok: true,
        verified: false,
        output: "Calendar sync is not available in hosted mode yet. Enter your timetable and events in Calendar — the planner uses them directly. (Google Calendar integration is planned.)",
      });
    }

    return NextResponse.json({ error: "unknown stage" }, { status: 400 });
  } catch (e) {
    const msg = (e as Error).message;
    await recordUsage(ctx, { provider: "cascade", kind: "review", ok: false, error: msg }).catch(() => {});
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
