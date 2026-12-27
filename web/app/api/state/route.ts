import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { stateSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const state = await stateSnapshot({ sb: auth.sb, uid: auth.user.id });
    return NextResponse.json(state);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
