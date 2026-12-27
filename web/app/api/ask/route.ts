import { NextResponse, after } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { ask, harvestFacts } from "@/lib/brain";
import { checkRate, recordUsage } from "@/lib/rate-limit";
import {
  loadProfile, listMemories, listTurns, logTurn, addMemory, listProjects, stateSnapshot,
} from "@/lib/store";
import { listGoals, loadOnboardingAnswers } from "@/lib/dolas-store";

export const dynamic = "force-dynamic";
// Vercel-specific; Netlify caps at 60s regardless — brain budget is 45s.
export const maxDuration = 60;

const Body = z
  .object({
    persona: z.string().min(1).max(40),
    message: z.string().min(1).max(4000),
    context: z.string().max(4000).optional(),
  })
  .strict();

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };

  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const { persona, message, context } = parsed.data;

    const rate = await checkRate(ctx, "chat");
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "rate_limited", detail: "AI endpoint limit reached for this minute. Wait a moment and retry." },
        { status: 429 },
      );
    }

    const [profile, memories, turns] = await Promise.all([
      loadProfile(ctx), listMemories(ctx, 24), listTurns(ctx, 6),
    ]);
    const [state, projects, goals, answers] = await Promise.all([
      stateSnapshot(ctx), listProjects(ctx), listGoals(ctx), loadOnboardingAnswers(ctx),
    ]);

    // Rolling context the board always sees: his numbers, his exams, his distractions, and his mistake history.
    const mistakes = memories.filter((m) =>
      ["mistake", "excuse", "pattern", "relapse", "fear"].includes(m.kind.toLowerCase())
    );
    const regularMemories = memories.filter(
      (m) => !["mistake", "excuse", "pattern", "relapse", "fear"].includes(m.kind.toLowerCase())
    );

    const mistakeContext =
      mistakes.length > 0
        ? [
            `## HIS RECORDED MISTAKES & RELAPSE PATTERNS (PREVENT RELAPSE!):`,
            ...mistakes.map((m) => `- [${m.kind.toUpperCase()}] ${m.text}`),
            `ANTI-RELAPSE LAW: If his message repeats any of these excuses or avoidance traps, CALL IT OUT IN YOUR VERY FIRST SENTENCE. Do not let him slide into old mistakes.`,
          ].join("\n")
        : "";

    const live = [
      `## LIVE CONTEXT (numbers only - cite these, never invent)`,
      `Blocks this week: ${state.kpi.executed_blocks}/${state.kpi.planned_blocks} (${state.kpi.week_execution_pct}%)`,
      `Today: ${state.kpi.today_executed}/${state.kpi.today_planned} planned blocks | Streak: ${state.kpi.streak} days`,
      `Reps this week: ${state.kpi.reps_total} (${JSON.stringify(state.kpi.reps_by_track)})`,
      `Study minutes this week: ${state.study.reduce((s, x) => s + x.minutes, 0)}`,
      `Distractions logged this week: ${state.distractions.length}`,
      `Revenue recorded all-time: $${state.kpi.revenue_total} (label: manually recorded)`,
      `Exam situation: ${profile.exam_note || "not recorded"}`,
      mistakeContext,
    ].filter(Boolean).join("\n");

    // Direction context (brief §3): every piece of advice must connect to the
    // long-term goals. Annual goals first, then their active children.
    const annual = goals.filter((g) => g.horizon === "annual" && g.status === "active");
    const direction = annual.length
      ? [
          `## WHERE THIS IS GOING (his goals — tie advice to these, never to generic ambition)`,
          ...annual.map((g) => {
            const kids = goals.filter(
              (k) => k.parent_id === g.id && k.status === "active",
            ).map((k) => `${k.horizon}: ${k.title} (${k.progress}%)`);
            return `- ANNUAL: ${g.title}${g.measurable_outcome ? ` — target: ${g.measurable_outcome}` : ""}${g.deadline ? ` — due ${g.deadline}` : ""}${kids.length ? `\n  children: ${kids.join(" | ")}` : ""}`;
          }),
        ].join("\n")
      : "";

    // Behavioural context (brief §6): known patterns inform how advice is framed.
    const behaviourEntries = Object.entries(answers).filter(
      ([k, v]) => typeof v === "string" && v.trim() &&
        ["procrastination_patterns", "focus_difficulties", "learning_preferences", "energy_patterns", "motivation_triggers", "previous_failures"].includes(k),
    );
    const behaviour = behaviourEntries.length
      ? [
          `## HOW HE ACTUALLY OPERATES (self-reported — frame advice around these realities)`,
          ...behaviourEntries.map(([k, v]) => `- ${k.replace(/_/g, " ")}: ${String(v).slice(0, 220)}`),
        ].join("\n")
      : "";

    const mergedContext = [live, direction, behaviour, context ?? ""].filter(Boolean).join("\n\n---\n\n");

    const startedAt = Date.now();
    const result = await ask({
      persona, message, profile,
      context: mergedContext,
      memories: regularMemories.map((m) => m.text),
      recentTurns: turns,
      projects,
    });

    // Honest telemetry (rate limiter + latency record).
    await recordUsage(ctx, {
      provider: result.brain, kind: "chat",
      latency_ms: Date.now() - startedAt, ok: true,
    });

    // Persist the turn. If ONLY the log write fails, the paid answer still
    // returns — with an honest warning (was: 500 discarding the answer, D18).
    let warning: string | undefined;
    try {
      await logTurn(ctx, persona, message, result.answer);
    } catch (logErr) {
      warning = `reply not saved to transcript: ${(logErr as Error).message.slice(0, 120)}`;
    }

    // Harvest durable facts AFTER the response is returned (serverless-safe
    // via after(); was a floating promise that could be frozen, D18).
    after(async () => {
      const facts = await harvestFacts(message, result.answer);
      for (const f of facts) {
        try {
          await addMemory(ctx, f.kind, f.fact);
        } catch {
          /* memory write failure must never break a reply */
        }
      }
    });

    return NextResponse.json(warning ? { ...result, warning } : result);
  } catch (e) {
    const msg = (e as Error).message;
    await recordUsage(ctx, { provider: "cascade", kind: "chat", ok: false, error: msg }).catch(() => {});
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
