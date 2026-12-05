"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Sparkles, X } from "lucide-react";
import { ADVISORS } from "@/lib/types";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; text: string; ts?: string; fromLog?: boolean };

export function ChatBoard({ persona }: { persona: string }) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [brain, setBrain] = useState<string | null>(null);
  const [openTurn, setOpenTurn] = useState<{ ts: string; persona: string; user_msg: string; reply: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const advisor = ADVISORS.find((a) => a.id === persona) ?? ADVISORS[0];

  useEffect(() => {
    setMessages([]);
    setBrain(null);
  }, [persona]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona, message: text }),
      });
      const data = await res.json();
      if (data.error) {
        setMessages((m) => [...m, { role: "assistant", text: `Error: ${data.error}` }]);
      } else {
        setBrain(data.brain ?? null);
        setMessages((m) => [...m, { role: "assistant", text: data.answer }]);
      }
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", text: `Bridge error: ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  function openFromLog(turn: { ts: string; persona: string; user_msg: string; reply: string }) {
    setOpenTurn(turn);
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <div className="min-w-0">
          <div className="headline text-[15px]">{advisor.name}</div>
          <div className="text-[11px] text-white/40">{advisor.sub}</div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {brain ? (
            <span className="chip !py-0.5 !text-[9px]">brain: {brain}</span>
          ) : null}
          <button
            onClick={() => router.push("/memory")}
            className="btn-ghost !px-2.5 !py-1 !text-[11px]"
            title="Read every previous conversation"
          >
            History
          </button>
        </div>
      </div>

      {/* messages: the scrollable region */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
        {messages.length === 0 ? (
          <div className="mx-auto mt-8 max-w-lg text-center">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-gold/25 bg-gold/10">
              <Sparkles className="h-6 w-6 text-gold" />
            </div>
            <h2 className="headline text-xl">{advisor.name}</h2>
            <p className="mt-1 text-sm text-white/45">{advisor.sub} — every answer names its method.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {[
                "How do I make J-cuts and clean audio in CapCut Desktop?",
                "I'm having a hard time and feel behind — give me logic and evidence",
                "Give me today's Python + Video Editing drill",
                "Roast my week with brutal truth — what am I avoiding?",
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 transition hover:border-gold/40 hover:text-gold-soft"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-3 py-3", m.role === "user" && "justify-end")}>
            {m.role === "assistant" ? (
              <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold/25 bg-gold/10 text-[10px] font-semibold text-gold">
                B
              </div>
            ) : null}
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed",
                m.role === "user"
                  ? "bg-gold text-ink"
                  : "border border-white/10 bg-white/[.04] text-navy-mist",
              )}
            >
              {m.role === "assistant" ? (
                <Answer text={m.text} />
              ) : (
                <span>{m.text}</span>
              )}
            </div>
          </div>
        ))}
        {busy ? (
          <div className="flex items-center gap-2 py-3 text-xs text-white/40">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
            {advisor.name} is thinking…
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {/* composer */}
      <div className="border-t border-white/10 bg-black/20 px-5 py-3">
        {brain ? (
          <div className="mb-2 font-mono text-[10px] text-white/30">
            brain: {brain} · turn recorded to transcript
          </div>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            placeholder={`Ask ${advisor.name}...`}
            className="field max-h-40 min-h-[42px] flex-1 resize-none py-2.5"
          />
          <button onClick={send} disabled={busy || !input.trim()} className="btn-gold h-[42px] px-4">
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>

      {openTurn ? (
        <TurnSheet turn={openTurn} onClose={() => setOpenTurn(null)} />
      ) : null}
    </div>
  );
}

/** Basic markdown: bold, italic, code, bullets, numbered lines, headings. */
export function Answer({ text }: { text: string }) {
  const lines = String(text).split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        if (/^\s*$/.test(line)) return <div key={i} className="h-1" />;
        if (/^#{1,3}\s/.test(line)) {
          return (
            <div key={i} className="pt-2 font-display text-[14px] font-semibold text-white">
              {inline(line.replace(/^#{1,3}\s*/, ""))}
            </div>
          );
        }
        if (/^\s*[-*•]\s/.test(line)) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-gold">•</span>
              <span className="flex-1">{inline(line.replace(/^\s*[-*•]\s*/, ""))}</span>
            </div>
          );
        }
        if (/^\s*\d+[.)]\s/.test(line)) {
          const n = line.match(/^\s*(\d+)/)?.[1];
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="font-mono text-[11px] text-gold/70">{n}.</span>
              <span className="flex-1">{inline(line.replace(/^\s*\d+[.)]\s*/, ""))}</span>
            </div>
          );
        }
        return (
          <p key={i} className="mb-0.5 last:mb-0">
            {inline(line)}
          </p>
        );
      })}
    </div>
  );
}

function inline(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4)
      return <strong key={i} className="font-semibold text-white">{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2)
      return <em key={i} className="italic text-gold-soft">{p.slice(1, -1)}</em>;
    if (p.startsWith("`") && p.endsWith("`") && p.length > 2)
      return (
        <code key={i} className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[12px] text-gold-soft">
          {p.slice(1, -1)}
        </code>
      );
    return <span key={i}>{p}</span>;
  });
}

/** Re-read any past conversation in full. */
export function TurnSheet({
  turn, onClose,
}: {
  turn: { ts: string; persona: string; user_msg: string; reply: string };
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <div className="panel flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <div className="min-w-0">
            <div className="kicker">Past conversation · {turn.persona}</div>
            <div className="font-mono text-[10px] text-white/30">{turn.ts.replace("T", " ")}</div>
          </div>
          <button onClick={onClose} className="btn-ghost !px-2.5 !py-1">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <div className="kicker mb-1.5">You asked</div>
            <div className="rounded-xl bg-gold px-4 py-3 text-[13.5px] leading-relaxed text-ink">
              {turn.user_msg}
            </div>
          </div>
          <div>
            <div className="kicker mb-1.5">The board answered</div>
            <div className="rounded-xl border border-white/10 bg-white/[.03] px-4 py-3 text-[13.5px] leading-relaxed text-navy-mist">
              <Answer text={turn.reply} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
