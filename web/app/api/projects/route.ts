import { NextResponse } from "next/server";
import { listProjects, saveProject } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ projects: await listProjects() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await saveProject({
      id: body.id || undefined,
      name: String(body.name || ""),
      url: String(body.url || ""),
      status: String(body.status || "explored"),
      audience: String(body.audience || ""),
      summary: String(body.summary || ""),
      users: Number(body.users || 0),
      evidence: String(body.evidence || ""),
      next_step: String(body.next_step || ""),
    });
    return NextResponse.json({ ok: true, projects: await listProjects() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
