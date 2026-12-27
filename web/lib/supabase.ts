// ============================================================================
// SUPABASE ACCESS — real authentication, no env-var identity.
// ============================================================================
// SECURITY MODEL (Stage 1):
//   * The browser signs in with Supabase Auth (email + password). The session
//     lives in httpOnly cookies via @supabase/ssr.
//   * EVERY server-side read/write runs as the signed-in user (session client),
//     so RLS is actually enforced end-to-end. There is no "identity env var".
//   * sbAdmin() (service role, RLS bypassing) exists ONLY for the one-time data
//     migration script and scripts/seed.ts — never for request handling.
// The old BOSS_USER_ID / NEXT_PUBLIC_BOSS_USER_ID identity path is deleted.
// ============================================================================
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
export const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";

/** App is usable only with the public URL + anon key (session path). */
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON);

let _admin: SupabaseClient | null = null;

/**
 * Service-role client. BYPASSES RLS. Server-side scripts only (seed, one-time
 * migrations). Never call from a request handler — use `sbServer()` instead.
 */
export function sbAdmin(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_SERVICE) throw new Error("supabase service role not configured");
  if (!_admin) {
    _admin = createClient(SUPABASE_URL, SUPABASE_SERVICE, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _admin;
}

/**
 * Request-scoped client bound to the caller's session cookies. RLS applies to
 * every query. Must be called inside a server context (route handler / server
 * component). Returns null when the environment is not configured.
 */
export async function sbServer(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured) return null;
  const jar = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON, {
    cookies: {
      getAll() {
        return jar.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) jar.set(name, value, options);
        } catch {
          // setAll from a Server Component throws — the middleware refreshes
          // sessions there, so this is safe to ignore.
        }
      },
    },
  });
}

/** Which env inputs the app needs, for the health report. */
export function missingSupabaseEnv(): string[] {
  const missing: string[] = [];
  if (!SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!SUPABASE_ANON) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!SUPABASE_SERVICE) missing.push("SUPABASE_SERVICE_ROLE_KEY"); // scripts only
  return missing;
}
