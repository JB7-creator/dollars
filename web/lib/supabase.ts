// Supabase access. SERVER-SIDE ONLY for the admin client - the service role key
// must never reach the browser bundle. The browser uses the anon key + RLS.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
export const SUPABASE_SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_SERVICE);

let _admin: SupabaseClient | null = null;
let _anon: SupabaseClient | null = null;

/** Server-side client. Bypasses RLS, so it must only ever run in route handlers. */
export function sbAdmin(): SupabaseClient {
  if (!supabaseConfigured) throw new Error("supabase not configured");
  if (!_admin) {
    _admin = createClient(SUPABASE_URL, SUPABASE_SERVICE, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _admin;
}

/** Browser-safe client. RLS applies: users only ever see their own rows. */
export function sbAnon(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  if (!_anon) _anon = createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: true } });
  return _anon;
}

/** The owner's auth.uid. Single-user MVP: set it once in the environment. */
export function ownerId(): string | null {
  const id = process.env.BOSS_USER_ID?.trim() || process.env.NEXT_PUBLIC_BOSS_USER_ID?.trim();
  return id || null;
}

/** Exactly which inputs the Supabase backend needs, for /api/health. */
export function missingSupabaseEnv(): string[] {
  const missing: string[] = [];
  if (!SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!SUPABASE_SERVICE) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!ownerId()) missing.push("BOSS_USER_ID");
  return missing;
}
