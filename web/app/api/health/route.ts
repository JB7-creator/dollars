import { NextResponse } from "next/server";
import { existsSync } from "node:fs";
import path from "node:path";
import { SUPABASE_URL, SUPABASE_SERVICE, supabaseConfigured, ownerId, missingSupabaseEnv } from "@/lib/supabase";
import { backend } from "@/lib/store";
import { brainStatus } from "@/lib/brain";

export const dynamic = "force-dynamic";

/**
 * Open this on the live URL: /api/health
 * It tells you exactly which backend is running and which env vars are missing,
 * without ever printing a value.
 */
export async function GET() {
  const agentDir = path.resolve(process.cwd(), "..", "boss-agent");
  const python = path.join(agentDir, ".venv", "Scripts", "python.exe");
  const b = backend();

  return NextResponse.json({
    backend: b,
    supabase_configured: supabaseConfigured,
    user_id_set: Boolean(ownerId()),
    missing_supabase_env: missingSupabaseEnv(),
    python_brain_available: existsSync(python),
    llm: brainStatus(),
    next_public_url_set: Boolean(SUPABASE_URL),
    service_key_set: Boolean(SUPABASE_SERVICE),
    vercel_env: process.env.VERCEL_ENV ?? "local",
    fix: b === "python" && !existsSync(python)
      ? "Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and BOSS_USER_ID in Vercel for this environment, then redeploy. Until then there is no brain on this host."
      : undefined,
  });
}
