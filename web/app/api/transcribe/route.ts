import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { checkRate, recordUsage } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 20 * 1024 * 1024; // 20MB ≈ minutes of speech; whisper free limit is 25MB
const WHISPER_MODEL = "whisper-large-v3-turbo"; // probed live with the account key

/**
 * POST /api/transcribe — voice dictation for THE VAULT.
 * Accepts a recorded audio blob (webm/opus from MediaRecorder, mp4 from Safari)
 * and returns its transcript via Groq Whisper. Authenticated + rate limited.
 */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    const key = process.env.GROQ_API_KEY?.trim();
    if (!key) return NextResponse.json({ error: "transcription is not configured (GROQ_API_KEY missing)" }, { status: 503 });

    const rate = await checkRate(ctx, "transcription", 12);
    if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "file field required" }, { status: 400 });
    }
    if (file.size === 0) return NextResponse.json({ error: "empty recording" }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "recording too large (max 20MB)" }, { status: 413 });

    const out = new FormData();
    out.append("file", file, file.name || "voice.webm");
    out.append("model", WHISPER_MODEL);
    out.append("response_format", "json");

    const startedAt = Date.now();
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: out,
      signal: AbortSignal.timeout(50_000),
    });
    const latency = Date.now() - startedAt;

    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      await recordUsage(ctx, { provider: "groq", model: WHISPER_MODEL, kind: "transcription", latency_ms: latency, ok: false, error: `${res.status}: ${detail}` });
      return NextResponse.json({ error: `transcription failed (${res.status}) — try again or type it` }, { status: 502 });
    }

    const json = (await res.json()) as { text?: string };
    await recordUsage(ctx, { provider: "groq", model: WHISPER_MODEL, kind: "transcription", latency_ms: latency, ok: true });
    return NextResponse.json({ text: (json.text ?? "").trim() });
  } catch (e) {
    const msg = (e as Error).message;
    await recordUsage(ctx, { provider: "groq", model: WHISPER_MODEL, kind: "transcription", ok: false, error: msg }).catch(() => {});
    return NextResponse.json({ error: msg.slice(0, 200) }, { status: 500 });
  }
}
