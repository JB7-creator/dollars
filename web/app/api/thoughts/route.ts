import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { askJson } from "@/lib/brain";
import { checkRate, recordUsage } from "@/lib/rate-limit";
import { loadProfile, stateSnapshot, type Ctx } from "@/lib/store";
import { listGoals, listTracks } from "@/lib/dolas-store";
import { assembleBriefing } from "@/lib/intelligence/orchestrator";
import { Verdict, buildJudgePrompt, type Verdict as VerdictT } from "@/lib/vault";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Post = z
  .object({
    text: z.string().min(1).max(4000),
    source: z.enum(["typed", "speech"]).default("typed"),
  })
  .strict();

const Patch = z
  .object({
    id: z.string().uuid(),
    action: z.enum(["judge", "dismiss"]),
  })
  .strict();

/** Assemble the evidence briefing the judge sees (same one the lenses use). */
async function briefingFor(ctx: Ctx) {
  const [profile, state, goals, tracks] = await Promise.all([
    loadProfile(ctx), stateSnapshot(ctx), listGoals(ctx), listTracks(ctx),
  ]);
  return assembleBriefing({
    profile,
    kpis: state.kpi,
    goals,
    tracks,
    projects: state.projects,
    daily: state.daily,
  });
}

async function judge(ctx: Ctx, text: string): Promise<VerdictT | null> {
  const briefing = await briefingFor(ctx);
  const prompt = buildJudgePrompt({ text, briefing });
  const startedAt = Date.now();
  try {
    const verdict = await askJson({
      system: prompt.system,
      user: prompt.user,
      schema: Verdict,
      maxTokens: 1200,
    });
    await recordUsage(ctx, { provider: "cascade", kind: "classification", latency_ms: Date.now() - startedAt, ok: true });
    return verdict;
  } catch (e) {
    await recordUsage(ctx, { provider: "cascade", kind: "classification", ok: false, error: (e as Error).message }).catch(() => {});
    return null;
  }
}

/**
 * /api/thoughts — THE VAULT (brief Stage 6). GET lists the dump; POST saves a
 * raw thought and runs the strict verdict; PATCH re-judges or dismisses;
 * DELETE removes. The verdict failing never loses the dump (status stays
 * "inbox" and the client can re-judge).
 */
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const { data, error } = await auth.sb
      .from("thoughts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ thoughts: data ?? [] });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    const parsed = Post.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const rate = await checkRate(ctx, "classification");
    if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

    // 1. the dump is saved FIRST — a verdict failure must never lose it.
    const { data: row, error } = await ctx.sb
      .from("thoughts")
      .insert({
        user_id: ctx.uid,
        raw_text: parsed.data.text,
        source: parsed.data.source,
        kind: "reflection",
        status: "inbox",
      })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // 2. the strict verdict (may fail — then the dump stays honestly unjudged)
    const judgment = await judge(ctx, parsed.data.text);
    if (!judgment) {
      return NextResponse.json({
        thought: row,
        judgment: null,
        note: "saved, but the judge could not be reached — press Judge again",
      });
    }

    const { data: updated, error: uErr } = await ctx.sb
      .from("thoughts")
      .update({ status: "classified", judgment, reviewed_at: new Date().toISOString() })
      .eq("id", row.id)
      .select("*")
      .single();
    if (uErr) return NextResponse.json({ thought: row, judgment }, { status: 200 });

    return NextResponse.json({ thought: updated, judgment });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    const parsed = Patch.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const { id, action } = parsed.data;

    if (action === "dismiss") {
      const { data, error } = await ctx.sb
        .from("thoughts")
        .update({ status: "dismissed", reviewed_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ thought: data });
    }

    // action === "judge" — (re-)run the verdict on an existing dump
    const rate = await checkRate(ctx, "classification");
    if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    const { data: row, error: rErr } = await ctx.sb
      .from("thoughts")
      .select("raw_text")
      .eq("id", id)
      .maybeSingle();
    if (rErr) return NextResponse.json({ error: rErr.message }, { status: 500 });
    if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });

    const judgment = await judge(ctx, row.raw_text);
    if (!judgment) return NextResponse.json({ error: "the judge could not be reached — try again" }, { status: 502 });

    const { data, error } = await ctx.sb
      .from("thoughts")
      .update({ status: "classified", judgment, reviewed_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ thought: data });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!id || !z.string().uuid().safeParse(id).success) {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }
    const { error } = await auth.sb.from("thoughts").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
