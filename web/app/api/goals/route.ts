import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { deleteGoal, listGoals, saveGoal } from "@/lib/dolas-store";

export const dynamic = "force-dynamic";

const GoalPatch = z
  .object({
    id: z.string().uuid().optional(),
    parent_id: z.string().uuid().nullable().optional(),
    horizon: z.enum(["annual", "quarterly", "monthly", "weekly", "daily"]).optional(),
    title: z.string().min(1).max(200).optional(),
    reason: z.string().max(1000).optional(),
    measurable_outcome: z.string().max(500).optional(),
    deadline: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "deadline must be YYYY-MM-DD")
      .nullable()
      .optional(),
    track_id: z.string().uuid().nullable().optional(),
    status: z.enum(["active", "done", "paused", "dropped"]).optional(),
    progress: z.number().int().min(0).max(100).optional(),
    sort_order: z.number().int().optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    // title is required when creating (no id); optional on a verified update
    if (!v.id && (!v.title || v.title.trim().length === 0)) {
      ctx.addIssue({ code: "custom", path: ["title"], message: "title is required to create a goal" });
    }
  });

export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json({ goals: await listGoals({ sb: auth.sb, uid: auth.user.id }) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const parsed = GoalPatch.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const goal = await saveGoal({ sb: auth.sb, uid: auth.user.id }, parsed.data);
    return NextResponse.json({ ok: true, goal });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const id = new URL(req.url).searchParams.get("id") ?? "";
    if (!z.string().uuid().safeParse(id).success) {
      return NextResponse.json({ error: "invalid id" }, { status: 400 });
    }
    await deleteGoal({ sb: auth.sb, uid: auth.user.id }, id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
