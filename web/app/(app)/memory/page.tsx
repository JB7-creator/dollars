"use client";

import { useEffect, useState } from "react";
import type { BossState } from "@/lib/types";
import { TopBar } from "@/components/rail";

export default function MemoryPage() {
  const [state, setState] = useState<BossState | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/api/state", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => !d.error && setState(d as BossState));
  }, []);

  if (!state) return <div className="grid h-full place-items-center text-sm text-white/40">Loading…</div>;

  const turns = state.turns.filter(
    (t) =>
      !q.trim() ||
      t.user_msg.toLowerCase().includes(q.toLowerCase()) ||
      t.reply.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <>
      <TopBar
        kicker={`${state.transcript_count} turns recorded`}
        title="Memory"
        right={
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search past conversations"
            className="field w-64"
          />
        }
      />
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="panel p-4">
            <div className="kicker mb-3">Identity profile</div>
            <div className="space-y-2 text-[13px]">
              {Object.entries(state.profile).map(([k, v]) =>
                v ? (
                  <div key={k} className="flex gap-3">
                    <span className="w-24 shrink-0 text-[10px] uppercase tracking-wider text-white/30">
                      {k.replace("_", " ")}
                    </span>
                    <span className="text-white/75">{v}</span>
                  </div>
                ) : null,
              )}
            </div>
          </div>
          <div className="panel p-4">
            <div className="kicker mb-3">Durable facts ({state.memories.length})</div>
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {state.memories.map((m) => (
                <div key={m.id} className="rounded-lg border-l-2 border-gold/50 bg-white/[.03] px-3 py-2">
                  <div className="kicker text-[9px]">{m.kind}</div>
                  <div className="mt-0.5 text-xs text-white/70">{m.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {state.chat_summary ? (
          <div className="panel p-4">
            <div className="kicker mb-2">Rolling summary of past conversations</div>
            <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-white/70">
              {state.chat_summary}
            </pre>
          </div>
        ) : null}

        <div className="panel p-4">
          <div className="kicker mb-3">Conversation log</div>
          <div className="space-y-3">
            {turns.map((t, i) => (
              <div key={i} className="rounded-xl border border-white/[.08] bg-white/[.02] p-3">
                <div className="mb-1.5 flex items-center gap-2 text-[10px] text-white/30">
                  <span className="font-mono">{t.ts.replace("T", " ")}</span>
                  <span className="chip !py-0 !text-[9px]">{t.persona}</span>
                </div>
                <div className="text-[13px] text-white/85">{t.user_msg}</div>
                <div className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-[12px] text-white/45">
                  {t.reply}
                </div>
              </div>
            ))}
            {!turns.length ? <div className="text-xs text-white/35">No matching turns.</div> : null}
          </div>
        </div>
      </div>
    </>
  );
}
