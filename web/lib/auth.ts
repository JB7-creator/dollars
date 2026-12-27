// ============================================================================
// SERVER-SIDE AUTH — every API route verifies the caller's session here.
// ============================================================================
import { NextResponse } from "next/server";
import { sbServer } from "./supabase";
import type { User } from "@supabase/supabase-js";

export type AuthResult =
  | { ok: true; user: User; sb: NonNullable<Awaited<ReturnType<typeof sbServer>>> }
  | { ok: false; response: NextResponse };

/**
 * Verify the caller's Supabase session. Returns the user + a session-scoped
 * client (RLS enforced), or a 401/503 response to return immediately.
 * This is the single gate for every private API route — no route may skip it.
 */
export async function requireUser(): Promise<AuthResult> {
  const sb = await sbServer();
  if (!sb) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "supabase_not_configured" },
        { status: 503 },
      ),
    };
  }
  const { data, error } = await sb.auth.getUser();
  if (error || !data?.user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, user: data.user, sb };
}
