import { NextResponse } from "next/server";
import { missingSupabaseEnv } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * Public health check. Boolean-only by design: no backend mode, no env gap
 * names, no model cascade — those aid reconnaissance against an unauthenticated
 * deployment (defect D28). Detailed diagnostics live in the authenticated
 * Settings page, not here.
 */
export async function GET() {
  const missing = missingSupabaseEnv();
  const llmConfigured = Boolean(
    process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY ||
    process.env.NVIDIA_API_KEY || process.env.OPENROUTER_API_KEY,
  );
  return NextResponse.json({
    ok: true,
    database_configured: missing.length === 0,
    intelligence_configured: llmConfigured,
    time: new Date().toISOString(),
  });
}
