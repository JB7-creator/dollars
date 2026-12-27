import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { listProjects, saveProject } from "@/lib/store";

export const dynamic = "force-dynamic";

const ProjectPatch = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().min(1).max(120),
    url: z.string().max(300).default(""),
    status: z.enum(["active", "paused", "killed", "explored", "done"]).default("explored"),
    audience: z.string().max(300).default(""),
    summary: z.string().max(3000).default(""),
    users: z.number().int().min(0).default(0),
    evidence: z.string().max(1000).default(""),
    next_step: z.string().max(500).default(""),
  })
  .strict();

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json({ projects: await listProjects({ sb: auth.sb, uid: auth.user.id }) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const parsed = ProjectPatch.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    await saveProject({ sb: auth.sb, uid: auth.user.id }, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
