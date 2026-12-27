import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { loadProfile, saveProfile } from "@/lib/store";

export const dynamic = "force-dynamic";

const AVATAR_PATH = /^$|^avatars\/[0-9a-f-]{36}\/[\w.-]+$/;

/** Exactly what a caller may write. Validation lives here, not in the client. */
const ProfilePatch = z
  .object({
    name: z.string().max(120).optional(),
    age: z.string().max(8).optional(),
    place: z.string().max(120).optional(),
    hours: z.string().max(120).optional(),
    story: z.string().max(4000).optional(),
    identity: z.string().max(400).optional(),
    skills_now: z.string().max(2000).optional(),
    skills_target: z.string().max(2000).optional(),
    rolemodels: z.string().max(400).optional(),
    fear: z.string().max(400).optional(),
    why_goal: z.string().max(2000).optional(),
    goal_12m: z.string().max(2000).optional(),
    one_problem: z.string().max(1000).optional(),
    exam_note: z.string().max(2000).optional(),
    master_profile: z.string().max(12000).optional(),
    tone: z.enum(["brutal", "warm", "analytical"]).optional(),
    phase: z.enum(["skill_sprint", "exam"]).optional(),
    avatar_url: z.string().max(500).regex(AVATAR_PATH).or(z.literal("")).optional(),
    onboarded: z.boolean().optional(),
  })
  .strict();

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const profile = await loadProfile({ sb: auth.sb, uid: auth.user.id });
    return NextResponse.json({ profile });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

/** PATCH = partial profile update (profile editor). */
export async function PATCH(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const parsed = ProfilePatch.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const profile = await saveProfile({ sb: auth.sb, uid: auth.user.id }, parsed.data);
    return NextResponse.json({ ok: true, profile });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

/** POST = onboarding submit (same fields + the gate flag). */
export async function POST(req: Request) {
  return PATCH(req);
}
