import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import {
  addRep, logDay, addJournal, addStudy, addDistraction, saveExam, markStage, addMemory,
  updateScheduleBlock,
} from "@/lib/store";

export const dynamic = "force-dynamic";

/** One write endpoint for every button in the UI — now validated and authenticated. */
const Payload = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("rep"),
    track: z.string().min(1).max(40),
    count: z.number().int().min(1).max(100).default(1),
  }),
  z.object({
    action: z.literal("day"),
    planned: z.number().int().min(0).max(24),
    executed: z.number().int().min(0).max(24),
    hours: z.number().min(0).max(24).optional(),
    note: z.string().max(500).default(""),
    d: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }),
  z.object({ action: z.literal("journal"), text: z.string().min(1).max(8000) }),
  z.object({
    action: z.literal("study"),
    subject: z.string().min(1).max(120),
    topic: z.string().max(200).default(""),
    minutes: z.number().int().min(0).max(1440),
    quality: z.number().int().min(0).max(100).default(0),
    type: z.enum(["study", "retrieval", "past_paper"]).default("study"),
  }),
  z.object({
    action: z.literal("distraction"),
    source: z.string().min(1).max(60),
    minutes: z.number().int().min(0).max(600),
    context: z.string().max(300).default(""),
  }),
  z.object({
    action: z.literal("exam"),
    id: z.string().uuid().optional(),
    subject: z.string().min(1).max(120),
    exam_date: z.string().max(10).default(""),
    weight: z.number().min(0).max(10).default(1),
    confidence: z.number().int().min(1).max(5).default(1),
    status: z.enum(["planned", "studying", "done", "dropped", "active"]).default("active"),
  }),
  z.object({
    action: z.literal("stage"),
    stage: z.enum(["morning", "evening", "week", "sync", "plan", "review", "reps", "memory"]),
    ok: z.boolean(),
    note: z.string().max(300).default(""),
  }),
  z.object({
    action: z.literal("memory"),
    kind: z.string().min(1).max(24),
    text: z.string().min(1).max(1000),
  }),
  z.object({
    action: z.literal("mistake"),
    mistake: z.string().min(1).max(400),
    trigger: z.string().max(400).default(""),
    principle: z.string().max(400).default(""),
  }),
  // Server-verified schedule completion (fixes the localStorage trust hole, D21).
  z.object({
    action: z.literal("schedule_block"),
    id: z.string().uuid(),
    status: z.enum(["pending", "done", "skipped", "replanned"]),
    proof: z.string().max(500).default(""),
  }),
]);

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    const parsed = Payload.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const b = parsed.data;
    switch (b.action) {
      case "rep":
        await addRep(ctx, b.track, b.count);
        break;
      case "day":
        await logDay(ctx, { planned: b.planned, executed: b.executed, hours: b.hours, note: b.note, d: b.d });
        break;
      case "journal":
        await addJournal(ctx, b.text);
        break;
      case "study":
        await addStudy(ctx, { subject: b.subject, topic: b.topic, minutes: b.minutes, quality: b.quality, type: b.type });
        break;
      case "distraction":
        await addDistraction(ctx, b.source, b.minutes, b.context);
        break;
      case "exam":
        await saveExam(ctx, b);
        break;
      case "stage":
        await markStage(ctx, b.stage, b.ok, b.note);
        break;
      case "memory":
        await addMemory(ctx, b.kind, b.text);
        break;
      case "mistake": {
        const formatted = `MISTAKE: ${b.mistake} | EXCUSE/TRIGGER: ${b.trigger} | PRINCIPLE: ${b.principle}`;
        await addMemory(ctx, "mistake", formatted);
        break;
      }
      case "schedule_block":
        await updateScheduleBlock(ctx, b.id, { status: b.status, proof: b.proof });
        break;
    }
    // Every case either wrote successfully or threw — { ok: true } is honest.
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: `write failed: ${(e as Error).message}` }, { status: 500 });
  }
}
