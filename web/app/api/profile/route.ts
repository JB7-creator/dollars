import { NextResponse } from "next/server";
import { stateSnapshot } from "@/lib/store";
import { loadProfile, saveProfile } from "@/lib/store";

export const dynamic = "force-dynamic";

const EDITABLE = [
  "name", "place", "age", "story", "identity", "skills_now", "skills_target", "rolemodels",
  "fear", "why_goal", "hours", "one_problem", "goal_12m", "exam_note", "tone",
  "master_profile",
] as const;

export async function GET() {
  try {
    return NextResponse.json({ profile: await loadProfile() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

/** Profile update - onboarding AND the profile editor both call this. */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const patch: Record<string, string> = {};
    for (const k of EDITABLE) {
      if (k in body && body[k] !== undefined && body[k] !== null) patch[k] = String(body[k]).slice(0, 2000);
    }
    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: "no editable fields supplied" }, { status: 400 });
    }
    const saved = await saveProfile(patch);
    return NextResponse.json({ ok: true, profile: saved, state: await stateSnapshot() });
  } catch (e) {
    return NextResponse.json({ error: `profile save failed: ${(e as Error).message}` }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const patch: Record<string, string> = {};
    for (const k of EDITABLE) {
      if (k in body && body[k] !== undefined && body[k] !== null) patch[k] = String(body[k]).slice(0, 2000);
    }
    const saved = await saveProfile(patch);
    return NextResponse.json({ ok: true, profile: saved });
  } catch (e) {
    return NextResponse.json({ error: `profile patch failed: ${e instanceof Error ? e.message : String(e)}` }, { status: 500 });
  }
}
