"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { ADVISORS } from "@/lib/types";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; text: string };

export function ChatBoard({ persona }: { persona: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [brain, setBrain] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const advisor = ADVISORS.find((a) => a.id === persona) ?? ADVISORS[0];

  useEffect(() => {
    setMessages([]);
    setBrain(null);
  }, [persona]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
        {messages.length === 0 ? (
          <div className="mx-auto mt-10 max-w-lg text-center">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-gold/25 bg-gold/10">
              <Sparkles className="h-6 w-6 text-gold" />
            </div>
            <h2 className="headline text-xl">{advisor.name}</h2>
            <p className="mt-1 text-sm text-white/45">{advisor.sub} — every answer names its method.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {["What should I do today?", "Am I on track for 12 months?", "What am I avoiding?"].map(
                (s) => (
                  <button
                    key={s}
                    onClick={() => setInput(s)}
                    className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 transition hover:border-gold/40 hover:text-gold-soft"
                  >
                    {s}
                  </button>
                ),
              )}
            </div>
          </div>
        ) : null}

        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-3", m.role === "user" && "justify-end")}>
            {m.role === "assistant" ? (
              <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-gold/25 bg-gold/10 text-[10px] font-semibold text-gold">
                B
              </div>
            ) : null}
            <div
              className={cn(
                "max-w-[78%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed",
                m.role === "user"
                  ? "bg-gold text-ink"
                  : "border border-white/10 bg-white/[.04] text-navy-mist",
              )}
            >
              {m.role === "assistant" ? (
                <div className="prose-boss">
                  {m.text.split("\n").map((line, j) => (
                    <p key={j} className="mb-2 last:mb-0">
                      {line
                        .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
                        .map((p, k) =>
                          p.startsWith("**") && p.endsWith("**") ? (
                            <strong key={k}>{p.slice(2, -2)}</strong>
                          ) : p.startsWith("`") && p.endsWith("`") ? (
                            <code key={k}>{p.slice(1, -1)}</code>
                          ) : (
                            <span key={k}>{p}</span>
                          ),
                        )}
                    </p>
                  ))}
                </div>
              ) : (
                <span>{m.text}</span>
              )}
            </div>
          </div>
        ))}
        {busy ? (
          <div className="flex items-center gap-2 text-xs text-white/40">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
            {advisor.name} is thinking…
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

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
    </div>
  );
}
