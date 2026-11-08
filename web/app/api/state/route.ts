import { NextResponse } from "next/server";
import { stateSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** The whole UI reads ONE endpoint. Supabase when configured, Python otherwise. */
export async function GET() {
  try {
    const state = await stateSnapshot();
    return NextResponse.json(state);
  } catch (e) {
    return NextResponse.json({ error: `state failed: ${(e as Error).message}` }, { status: 500 });
  }
}
