"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, RotateCcw, Send } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Conversational onboarding (brief §2): an interview, not a questionnaire.
 * One POST per turn to /api/onboarding — the server extracts and saves the
 * structured fields itself; the client only renders and reports missing keys.
 */

/** Stable missing-keys from GET /api/onboarding -> human labels. */
export const ONBOARDING_LABELS: Record<string, string> = {
  name: "Name",
  place: "Location",
  story: "Your story",
  identity: "Identity",
  skills_now: "Current skills",
  skills_target: "Skills to build",
  hours: "Weekly hours",
  why_goal: "Your why",
  goal_12m: "12-month goal",
  one_problem: "The one problem",
  procrastination_patterns: "Procrastination patterns",
  focus_difficulties: "Focus difficulties",
  learning_preferences: "How you learn",
  energy_patterns: "Energy patterns",
  motivation_triggers: "Motivation triggers",
  previous_failures: "Past lessons",
  goals: "Goals",
};

export type OnboardingSnapshot = {
  profile: Record<string, string>;
  missing: string[];
  onboarded: boolean;
};

type Saved = {
  profile_fields: string[];
  behaviour_fields: string[];
  new_goals: number;
};

type Msg = { role: "user" | "assistant"; text: string; saved?: Saved };

/** A failed turn: the message never reached the server, so it is retryable. */
class TurnError extends Error {
  failed: string;
  fromInput: boolean;
  constructor(message: string, failed: string, fromInput: boolean) {
    super(message);
    this.failed = failed;
    this.fromInput = fromInput;
  }
}

const OPENER =
  "Let's build your profile properly. Tell me who you are and where you're starting from — your situation, what you're good at, and what you want. Two sentences is enough; I'll ask about what's missing as we go.";

export function OnboardingChat({
  initial,
  onMissing,
}: {
  initial: OnboardingSnapshot | null;
  onMissing: (missing: string[]) => void;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [err, setErr] = useState<{ message: string; failed: string; fromInput: boolean } | null>(
    null,
  );
  const seeded = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);

  // Seed the thread from the snapshot — hardcoded, no extra API call.
  useEffect(() => {
    if (!initial || seeded.current) return;
    seeded.current = true;
    const name = (initial.profile?.name ?? "").trim();
    setMessages([
      {
        role: "assistant",
        text: name
          ? `Welcome back, ${name}. You can update anything here — what's changed?`
          : OPENER,
      },
    ]);
    if (initial.onboarded) setComplete(true);
  }, [initial]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  async function send(raw: string, fromInput: boolean) {
    const text = raw.trim();
    if (!text || busy) return;
    setErr(null);
    setBusy(true);
    const base = messages;
    const next = [...base, { role: "user" as const, text }];
    setMessages(next);
    if (fromInput) setInput("");
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          // The route slices to its own window; stay under its zod max of 24.
          history: base.slice(-24).map((m) => ({ role: m.role, content: m.text })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        complete?: boolean;
        missing?: string[];
        saved?: Saved;
        error?: string;
      };
      if (!res.ok) {
        throw new TurnError(
          res.status === 429
            ? "Rate limit — wait a moment and send again."
            : data.error || `Request failed (${res.status})`,
          text,
          fromInput,
        );
      }
      setMessages([...next, { role: "assistant", text: data.reply ?? "", saved: data.saved }]);
      if (Array.isArray(data.missing)) onMissing(data.missing);
      if (data.complete) setComplete(true);
    } catch (e) {
      // Roll the optimistic turn back — typed text is never lost.
      setMessages(base);
      if (fromInput) setInput(text);
      setErr({
        message:
          e instanceof TurnError
            ? e.message
            : `Network error — your message was not sent. (${(e as Error).message})`,
        failed: text,
        fromInput,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel flex h-[65vh] min-h-[460px] flex-col overflow-hidden">
      {/* thread */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        {messages.map((m, i) => (
          <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div className="max-w-[85%]">
              <div
                className={cn(
                  "mb-1 text-[10px] font-semibold uppercase tracking-[.16em]",
                  m.role === "user" ? "text-right text-white/30" : "text-gold/70",
                )}
              >
                {m.role === "user" ? "You" : "DOLAS"}
              </div>
              <div
                className={cn(
                  "whitespace-pre-wrap rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed text-navy-mist",
                  m.role === "user"
                    ? "rounded-tr-sm border border-deepblue/40 bg-deepblue/20"
                    : "rounded-tl-sm border border-white/10 border-l-2 border-l-gold/70 bg-white/[.04]",
                )}
              >
                {m.text}
              </div>
              {m.saved ? <SavedNote saved={m.saved} /> : null}
            </div>
          </div>
        ))}
        {busy ? (
          <div className="flex items-center gap-2 text-[12px] text-white/40">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold/80" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold/60 [animation-delay:200ms]" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold/40 [animation-delay:400ms]" />
            </span>
            DOLAS is thinking…
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {/* completion */}
      {complete ? (
        <div className="border-t border-gold/25 bg-gold/[.06] px-5 py-4">
          <div className="kicker mb-1">Interview complete</div>
          <p className="text-[12.5px] leading-relaxed text-white/55">
            Your profile is live. Everything here can be edited later — in Profile and Goals, at
            any time.
          </p>
          <button onClick={() => router.push("/")} className="btn-gold mt-3">
            Enter DOLAS <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* error + retry */}
      {err ? (
        <div className="mx-5 mb-3 rounded-xl border border-signal-red/40 bg-signal-red/10 p-3.5">
          <div className="text-[12.5px] leading-relaxed text-signal-red">{err.message}</div>
          <button
            onClick={() => send(err.failed, err.fromInput)}
            disabled={busy}
            className="btn-ghost mt-2 !px-3 !py-1 !text-[12px]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      ) : null}

      {/* composer */}
      <div className="border-t border-white/10 p-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input, true);
            }
          }}
          rows={2}
          disabled={busy}
          aria-label="Reply to DOLAS"
          placeholder="Reply in your own words…"
          className="field resize-none leading-relaxed"
        />
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <button
            onClick={() => send("skip", false)}
            disabled={busy}
            className="btn-ghost !px-3 !py-1.5 !text-[12px]"
            title="The interviewer accepts this and moves on"
          >
            Skip this topic
          </button>
          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] text-white/25 md:block">
              Enter to send · Shift+Enter for a new line
            </span>
            <button
              onClick={() => send(input, true)}
              disabled={busy || !input.trim()}
              className="btn-gold"
            >
              Send <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** What the server just persisted — proof the conversation saves structure. */
function SavedNote({ saved }: { saved: Saved }) {
  const fields = [...saved.profile_fields, ...saved.behaviour_fields].map(
    (k) => ONBOARDING_LABELS[k] ?? k,
  );
  const parts: string[] = [];
  if (fields.length) parts.push(fields.join(", "));
  if (saved.new_goals > 0) {
    parts.push(`${saved.new_goals} new goal${saved.new_goals === 1 ? "" : "s"}`);
  }
  if (!parts.length) return null;
  return <div className="mt-1 text-[11px] text-white/30">Saved: {parts.join(" · ")}</div>;
}
