import { NextResponse } from "next/server";
import { sbServer } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/** Sign out: clears the session cookies server-side. */
export async function POST() {
  const sb = await sbServer();
  if (sb) await sb.auth.signOut();
  return NextResponse.json({ ok: true });
}
