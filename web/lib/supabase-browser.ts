"use client";
// ============================================================================
// BROWSER SUPABASE CLIENT (anon key only — safe in the browser, RLS applies).
// Used exclusively for auth (sign in / sign out). All data access goes through
// the authenticated API routes, which verify the session server-side.
// ============================================================================
import { createBrowserClient } from "@supabase/ssr";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

let _client: ReturnType<typeof createBrowserClient> | null = null;

export function sbBrowser() {
  if (!SUPABASE_URL || !SUPABASE_ANON) return null;
  if (!_client) _client = createBrowserClient(SUPABASE_URL, SUPABASE_ANON);
  return _client;
}
