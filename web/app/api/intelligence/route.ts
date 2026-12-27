import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { askJson } from "@/lib/brain";
import { checkRate, recordUsage } from "@/lib/rate-limit";
import { loadProfile, stateSnapshot, logTurn } from "@/lib/store";
import { listGoals, listTracks } from "@/lib/dolas-store";
import { selectLenses, assembleBriefing, buildSynthesisPrompt, Synthesis } from "@/lib/intelligence/orchestrator";
import { ALL_LENSES } from "@/lib/intelligence/lenses";
import { validateLens } from "@/lib/intelligence/lenses/framework";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  message: z.string().min(1).max(4000),
  full: z.boolean().default(false), // "run the full board" -> all seven lenses
}).strict();

/**
 * POST /api/intelligence — the Intelligence Board (brief §13.7).
 * Lens selection is deterministic; synthesis is ONE structured LLM call
 * producing a single recommendation with honest evidence labels.
 */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const rate = await checkRate(ctx, "lens");
    if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

    // Lens modules are validated at request time too (cheap, honest failure).
    const lensProblems = ALL_LENSES.flatMap(validateLens);
    if (lensProblems.length) {
      return NextResponse.json({ error: `lens configuration invalid: ${lensProblems[0]}` }, { status: 500 });
    }

    const [profile, state, goals, tracks] = await Promise.all([
      loadProfile(ctx), stateSnapshot(ctx), listGoals(ctx), listTracks(ctx),
    ]);

    const selections = selectLenses(parsed.data.message, ALL_LENSES, { full: parsed.data.full });
    const briefing = assembleBriefing({
      profile,
      kpis: state.kpi,
      goals,
      tracks,
      projects: state.projects,
      daily: state.daily,
    });
    const prompt = buildSynthesisPrompt({ message: parsed.data.message, selections, briefing });

    const startedAt = Date.now();
    const synthesis = await askJson({
      system: prompt.system,
      user: prompt.user,
      schema: { safeParse: (v: unknown) => Synthesis.safeParse(v) },
      maxTokens: 2000,
    });
    await recordUsage(ctx, {
      provider: "cascade", kind: "lens", latency_ms: Date.now() - startedAt, ok: true,
    });

    // Persist with lens metadata for analytics (kind "lens").
    try {
      await logTurn(ctx, `board[${selections.map((s) => s.lens.id).join("+")}]`, parsed.data.message, synthesis.decision);
    } catch {
      /* the synthesis already succeeded; a failed log must not discard it */
    }

    return NextResponse.json({
      synthesis,
      lenses: selections.map((s) => ({ id: s.lens.id, name: s.lens.name, matched: s.matched })),
    });
  } catch (e) {
    const msg = (e as Error).message;
    await recordUsage(ctx, { provider: "cascade", kind: "lens", ok: false, error: msg }).catch(() => {});
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
