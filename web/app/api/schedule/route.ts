import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { listScheduleBlocks, saveScheduleBlocks } from "@/lib/store";
import { todayKey } from "@/lib/dates";

export const dynamic = "force-dynamic";

const Block = z.object({
  slot_key: z.string().min(1).max(60),
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  end_time: z.string().regex(/^\d{2}:\d{2}$/),
  track: z.string().min(1).max(60),
  title: z.string().min(1).max(200),
  status: z.enum(["pending", "done", "skipped", "replanned"]).default("pending"),
  proof: z.string().max(500).default(""),
});

const PostBody = z.object({
  d: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  blocks: z.array(Block).max(24),
});

/** GET /api/schedule?d=YYYY-MM-DD — the day's time-block plan. */
export async function GET(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const d = new URL(req.url).searchParams.get("d") ?? todayKey();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      return NextResponse.json({ error: "invalid date" }, { status: 400 });
    }
    const blocks = await listScheduleBlocks({ sb: auth.sb, uid: auth.user.id }, d);
    return NextResponse.json({ d, blocks });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

/**
 * POST — save/replace the day's plan (generation or manual edit).
 * Completion status changes go through /api/write (action "schedule_block"),
 * which verifies the row exists and reports failure honestly.
 */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const parsed = PostBody.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const d = parsed.data.d ?? todayKey();
    await saveScheduleBlocks({ sb: auth.sb, uid: auth.user.id }, d, parsed.data.blocks);
    const blocks = await listScheduleBlocks({ sb: auth.sb, uid: auth.user.id }, d);
    return NextResponse.json({ ok: true, d, blocks });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
