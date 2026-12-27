"use client";
// ============================================================================
// VOICE RECORDER — real dictation for THE VAULT.
// Records via MediaRecorder (every modern browser), transcribes through
// /api/transcribe (Groq Whisper, key verified). No fake waveform theatrics —
// a live timer and an honest error if the mic is blocked.
// ============================================================================
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_SECONDS = 300; // five minutes is plenty for a dump; protects the budget

type Phase = "idle" | "recording" | "processing";

export function VoiceRecorder({ onText, disabled }: { onText: (text: string) => void; disabled?: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // release mic + timer no matter how the component unmounts
  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  function cleanup() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    recorderRef.current = null;
  }

  async function upload(blob: Blob) {
    setPhase("processing");
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", blob, "voice.webm");
      const res = await fetch("/api/transcribe", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error === "rate_limited") throw new Error("Rate limit — wait a moment, then record again.");
        throw new Error(data.error || `transcription failed (${res.status})`);
      }
      const text = String(data.text ?? "").trim();
      if (!text) throw new Error("Nothing came through — speak a little louder or type it.");
      onText(text);
      setPhase("idle");
    } catch (e) {
      setError((e as Error).message);
      setPhase("idle");
    }
  }

  async function start() {
    setError(null);
    setSeconds(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunksRef.current.push(ev.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        cleanup();
        if (blob.size > 1000) void upload(blob);
        else { setPhase("idle"); setError("Recording was too short — hold it for at least a second."); }
      };
      recorderRef.current = rec;
      rec.start(250);
      setPhase("recording");
      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_SECONDS) recorderRef.current?.stop();
          return s + 1;
        });
      }, 1000);
    } catch (e) {
      cleanup();
      setPhase("idle");
      const name = (e as Error).name;
      setError(
        name === "NotAllowedError" ? "Microphone blocked — allow mic access in your browser, then try again."
        : name === "NotFoundError" ? "No microphone found on this device."
        : `Could not start recording: ${(e as Error).message.slice(0, 100)}`,
      );
    }
  }

  function stop() {
    recorderRef.current?.stop(); // onstop does the cleanup + upload
  }

  const mm = Math.floor(seconds / 60);
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="flex flex-col items-start gap-1.5">
      {phase === "idle" && (
        <button type="button" onClick={start} disabled={disabled} className="btn-ghost" title="Dictate — transcribed with Whisper">
          <Mic className="h-4 w-4" />
          Dictate
        </button>
      )}
      {phase === "recording" && (
        <button type="button" onClick={stop} className="btn-ghost border-signal-red/40 text-signal-red" title="Stop and transcribe">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal-red opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-signal-red" />
          </span>
          <Square className="h-3.5 w-3.5" />
          Stop · {mm}:{ss}
        </button>
      )}
      {phase === "processing" && (
        <span className="btn-ghost cursor-default opacity-70">
          <Loader2 className="h-4 w-4 animate-spin" />
          Transcribing…
        </span>
      )}
      {error && <p className="text-[11px] text-signal-red" role="alert">{error}</p>}
      {phase !== "recording" || seconds < 5 ? null : (
        <p className={cn("text-[10px] text-white/30")}>{MAX_SECONDS - seconds}s left</p>
      )}
    </div>
  );
}
