"use client";

import { useState } from "react";
import { ADVISORS } from "@/lib/types";
import { ChatBoard } from "@/components/chat";
import { TopBar } from "@/components/rail";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const [persona, setPersona] = useState<string>("board");
  const active = ADVISORS.find((a) => a.id === persona)!;

  return (
    <>
      <TopBar kicker="Board room" title={active.name} right={<div className="chip">{active.sub}</div>} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-row">
        <aside className="w-[260px] shrink-0 overflow-y-auto border-r border-white/10 bg-ink/60 p-3">
          <div className="kicker mb-2 px-2">Advisors</div>
          <div className="space-y-1">
            {ADVISORS.map((a) => (
              <button
                key={a.id}
                onClick={() => setPersona(a.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition",
                  persona === a.id
                    ? "bg-gold/[.12] text-gold"
                    : "text-white/60 hover:bg-white/[.04] hover:text-white/85",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[10px] font-semibold",
                    persona === a.id
                      ? "border-gold/40 bg-gold/15 text-gold"
                      : "border-white/10 bg-white/[.04] text-white/60",
                  )}
                >
                  {a.name.slice(0, 2)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-[13px] font-semibold">{a.name}</span>
                  <span className="block truncate text-[10px] text-white/35">{a.sub}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="gold-rule my-4" />
          <div className="px-2 text-[11px] leading-relaxed text-white/30">
            Every advisor answers with: <span className="text-gold/70">METHOD</span> ·{" "}
            <span className="text-gold/70">LENS</span> · one decision · one measurable next step.
          </div>
        </aside>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <ChatBoard key={persona} persona={persona} />
        </div>
      </div>
    </>
  );
}
