"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, MessageSquareQuote, ChevronDown } from "lucide-react";
import type { BossState, Turn } from "@/lib/types";
import { TopBar } from "@/components/rail";
import { Answer } from "@/components/chat";
import { StatCard } from "@/components/metrics";
import { cn } from "@/lib/utils";

export default function MemoryPage() {
  const [state, setState] = useState<BossState | null>(null);
  const [q, setQ] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/state", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) setState(d as BossState);
      });
  }, []);

  const turns: Turn[] = state?.turns ?? [];

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return turns;
    return turns.filter(
      (x) => x.user_msg.toLowerCase().includes(t) || x.reply.toLowerCase().includes(t),
    );
  }, [q, turns]);

  if (!state) return <div className="grid h-full place-items-center text-sm text-white/40">Loading…</div>;

  return (
    <>
      <TopBar
        kicker={`${turns.length} turns recorded · ${state.memories.length} durable facts`}
        title="Memory"
        right={
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search past conversations"
              className="field w-64 !py-1.5 !pl-8"
            />
          </div>
        }
      />
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
        {/* identity + durable facts */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="panel p-4">
            <div className="kicker mb-3">Identity profile</div>
            <div className="space-y-2 text-[13px]">
              {Object.entries(state.profile)
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex gap-3">
                    <span className="w-24 shrink-0 text-[10px] uppercase tracking-wider text-white/30">
                      {k.replace(/_/g, " ")}
                    </span>
                    <span className="text-white/75">{String(v).slice(0, 240)}</span>
                  </div>
                ))}
              {!Object.values(state.profile).some(Boolean) ? (
                <div className="text-xs text-white/35">Profile is empty.</div>
              ) : null}
            </div>
          </div>
          <div className="panel p-4">
            <div className="kicker mb-3">Durable facts ({state.memories.length})</div>
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {state.memories.map((m) => (
                <div key={m.id} className="rounded-lg border-l-2 border-gold/50 bg-white/[.03] px-3 py-2">
                  <div className="kicker text-[9px]">{m.kind}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-white/70">{m.text}</div>
                </div>
              ))}
              {!state.memories.length ? (
                <div className="text-xs text-white/35">Nothing stored yet.</div>
              ) : null}
            </div>
          </div>
        </div>

        {/* real transcript count — there is no rolling summary in the TypeScript brain */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label="Conversations logged"
            value={state.transcript_count}
            sub="every turn kept verbatim below"
          />
        </div>

        {/* full transcript — every turn re-readable */}
        <div className="panel p-4">
          <div className="kicker mb-1 flex items-center gap-2">
            <MessageSquareQuote className="h-3.5 w-3.5 text-gold/70" /> Conversation log
          </div>
          <p className="mb-3 text-[11px] text-white/35">
            Newest first. Click any turn to re-read the full answer.
          </p>
          <div className="space-y-2">
            {filtered.map((t) => (
              <TurnCard
                key={`${t.ts}-${t.persona}-${t.user_msg.slice(0, 20)}`}
                turn={t}
                open={openIdx === turns.indexOf(t)}
                onToggle={() =>
                  setOpenIdx((cur) => (cur === turns.indexOf(t) ? null : turns.indexOf(t)))
                }
              />
            ))}
            {!filtered.length ? (
              <div className="text-xs text-white/35">
                {turns.length ? "No matching turns." : "No conversations yet — ask the board something."}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}

function TurnCard({
  turn, open, onToggle,
}: {
  turn: Turn;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/8 bg-white/[.02]">
      <button onClick={onToggle} className="w-full p-3 text-left transition hover:bg-white/[.03]">
        <div className="mb-1.5 flex items-center gap-2 text-[10px] text-white/30">
          <span className="font-mono">{turn.ts.replace("T", " ").slice(0, 16)}</span>
          <span className="chip !py-0.5 !text-[9px]">{turn.persona}</span>
          <ChevronDown
            className={cn("ml-auto h-3.5 w-3.5 transition", open && "rotate-180")}
          />
        </div>
        <div className="text-[13px] text-white/85">{turn.user_msg}</div>
        {!open ? (
          <div className="mt-1.5 text-[12px] leading-relaxed text-white/45">
            {turn.reply.slice(0, 220)}
            {turn.reply.length > 220 ? "…" : ""}
          </div>
        ) : null}
      </button>
      {open ? (
        <div className="space-y-3 border-t border-white/8 bg-black/20 p-3">
          <div>
            <div className="kicker mb-1.5">You asked</div>
            <div className="rounded-lg bg-gold px-3 py-2 text-[13px] leading-relaxed text-ink">
              {turn.user_msg}
            </div>
          </div>
          <div>
            <div className="kicker mb-1.5">The board answered</div>
            <div className="rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 text-[13px] leading-relaxed text-navy-mist">
              <Answer text={turn.reply} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
