import { NextResponse } from "next/server";
import {
  addRep, logDay, addJournal, addStudy, addDistraction, saveExam, markStage, addMemory,
  invalidatePyCache,
} from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

type Action =
  | "rep" | "day" | "journal" | "study" | "distraction" | "exam" | "stage" | "memory" | "mistake";

/** One write endpoint for every button in the UI. Keeps the client dumb. */
export async function POST(req: Request) {
  try {
    const run = async () => {
    const body = await req.json();
    const action = String(body.action) as Action;

    switch (action) {
      case "rep":
        await addRep(String(body.track || "design"), Number(body.count || 1));
        return NextResponse.json({ ok: true });
      case "day":
        await logDay(Number(body.planned || 0), Number(body.executed || 0), String(body.note || ""));
        return NextResponse.json({ ok: true });
      case "journal":
        await addJournal(String(body.text || ""));
        return NextResponse.json({ ok: true });
      case "study":
        await addStudy({
          subject: String(body.subject || ""),
          topic: String(body.topic || ""),
          minutes: Number(body.minutes || 0),
          quality: Number(body.quality || 0),
          type: String(body.type || "study"),
        });
        return NextResponse.json({ ok: true });
      case "distraction":
        await addDistraction(String(body.source || "phone"), Number(body.minutes || 0), String(body.context || ""));
        return NextResponse.json({ ok: true });
      case "exam":
        await saveExam({
          id: body.id,
          subject: String(body.subject || ""),
          exam_date: body.exam_date || "",
          weight: Number(body.weight || 1),
          confidence: Number(body.confidence || 1),
          status: String(body.status || "active"),
        });
        return NextResponse.json({ ok: true });
      case "stage":
        await markStage(String(body.stage), Boolean(body.ok), String(body.note || ""));
        return NextResponse.json({ ok: true });
      case "memory":
        await addMemory(String(body.kind || "situation"), String(body.text || ""));
        return NextResponse.json({ ok: true });
      case "mistake": {
        const mistake = String(body.mistake || "").trim();
        const trigger = String(body.trigger || "").trim();
        const principle = String(body.principle || "").trim();
        const formatted = `MISTAKE: ${mistake} | EXCUSE/TRIGGER: ${trigger} | PRINCIPLE: ${principle}`;
        await addMemory("mistake", formatted);
        return NextResponse.json({ ok: true });
      }
      default:
        return NextResponse.json({ error: `unknown action "${action}"` }, { status: 400 });
    }
    };
    const res = await run();
    invalidatePyCache();
    return res;
  } catch (e) {
    return NextResponse.json({ error: `write failed: ${(e as Error).message}` }, { status: 500 });
  }
}
