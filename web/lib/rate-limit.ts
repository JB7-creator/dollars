// ============================================================================
// RATE LIMITING for expensive AI endpoints (brief §16).
// ============================================================================
// Implementation: count this user's provider_usage rows for the given kind in
// the trailing window. Rows are only inserted by real, successful-or-attempted
// provider calls, so the counter is both the limiter and the usage telemetry —
// one source of truth. Races under-count slightly under concurrency; that is
// acceptable for per-user quota protection (not a billing boundary).
// ============================================================================
import type { Ctx } from "./store";

export const LIMITS: Record<string, number> = {
  chat: 10,        // /api/ask   — per minute
  lens: 6,         // /api/intelligence (Stage 4)
  planning: 6,     // planner endpoints (Stage 3)
  review: 4,       // /api/pipeline review stages
  research: 6,     // /api/research (Stage 6)
  classification: 20,
  extraction: 20,
  transcription: 12, // /api/transcribe (vault dictation)
};

export type RateResult = { allowed: boolean; remaining: number };

export async function checkRate(ctx: Ctx, kind: string, perMinute = LIMITS[kind] ?? 10): Promise<RateResult> {
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count, error } = await ctx.sb
    .from("provider_usage")
    .select("id", { count: "exact", head: true })
    .eq("kind", kind)
    .gte("ts", since);
  if (error) return { allowed: true, remaining: perMinute }; // fail open on telemetry errors
  const used = count ?? 0;
  return { allowed: used < perMinute, remaining: Math.max(perMinute - used, 0) };
}

/** Record one provider call (success or failure) — the honest telemetry row. */
export async function recordUsage(
  ctx: Ctx,
  row: {
    provider: string; model?: string; kind: string; latency_ms?: number;
    prompt_tokens?: number; completion_tokens?: number; ok?: boolean; error?: string;
  },
): Promise<void> {
  try {
    await ctx.sb.from("provider_usage").insert({
      user_id: ctx.uid,
      provider: row.provider,
      model: row.model ?? "",
      kind: row.kind,
      latency_ms: row.latency_ms ?? null,
      prompt_tokens: row.prompt_tokens ?? null,
      completion_tokens: row.completion_tokens ?? null,
      ok: row.ok ?? true,
      error: (row.error ?? "").slice(0, 500),
    });
  } catch {
    // telemetry must never break the request
  }
}
