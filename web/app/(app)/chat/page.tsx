"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ADVISORS } from "@/lib/types";
import { ChatBoard } from "@/components/chat";
import { ScenarioWarRoom } from "@/components/scenario-war-room";
import { TopBar } from "@/components/rail";
import { cn } from "@/lib/utils";
import { Sparkles, MessageSquare, Swords } from "lucide-react";

function ChatInner() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"chat" | "war-room">("chat");
  const [persona, setPersona] = useState<string>("board");

  useEffect(() => {
    const mode = searchParams.get("mode");
    if (mode === "war-room") setTab("war-room");
    const adv = searchParams.get("advisor");
    if (adv && ADVISORS.some((a) => a.id === adv)) {
      setPersona(adv);
    }
  }, [searchParams]);

  const active = ADVISORS.find((a) => a.id === persona) ?? ADVISORS[0];

  function handleDiscussInChat(advisorId: string) {
    setPersona(advisorId);
    setTab("chat");
  }

  return (
    <>
      <TopBar
        kicker="Board room"
        title={tab === "war-room" ? "Scenario War Room" : active.name}
        right={
          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-white/10 bg-black/40 p-1">
              <button
                type="button"
                onClick={() => setTab("chat")}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition",
                  tab === "chat"
                    ? "bg-gold text-ink shadow-glow"
                    : "text-white/60 hover:text-white"
                )}
              >
                <MessageSquare className="h-3.5 w-3.5" /> 1-on-1 Chat
              </button>
              <button
                type="button"
                onClick={() => setTab("war-room")}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition",
                  tab === "war-room"
                    ? "bg-deepblue text-white shadow-glowBlue"
                    : "text-white/60 hover:text-white"
                )}
              >
                <Swords className="h-3.5 w-3.5" /> Scenario War Room
              </button>
            </div>
            <div className="chip-deepblue !text-[11px] hidden sm:inline-flex">
              {tab === "war-room" ? "1% Problem Solver" : active.sub}
            </div>
          </div>
        }
      />

      {tab === "war-room" ? (
        <div className="flex-1 overflow-y-auto p-6">
          <ScenarioWarRoom onDiscussInChat={handleDiscussInChat} />
        </div>
      ) : (
        <div className="flex min-h-0 min-w-0 flex-1 flex-row">
          <aside className="w-[280px] shrink-0 overflow-y-auto border-r border-white/10 bg-ink/70 p-3">
            <div className="mb-2 flex items-center justify-between px-2">
              <div className="kicker !text-deepblue-soft">Your 7 Advisors</div>
              <button
                type="button"
                onClick={() => setTab("war-room")}
                className="text-[10px] text-gold hover:underline flex items-center gap-1"
              >
                <Sparkles className="h-3 w-3" /> War Room
              </button>
            </div>

            <div className="space-y-1">
              {ADVISORS.map((a) => {
                const isSelected = persona === a.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => setPersona(a.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition",
                      isSelected
                        ? "border border-deepblue/50 bg-deepblue/20 text-white shadow-glowBlue"
                        : "border border-transparent text-white/65 hover:bg-white/[.04] hover:text-white"
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-xl border text-[11px] font-bold",
                        isSelected
                          ? "border-gold/50 bg-gold/15 text-gold"
                          : "border-white/10 bg-white/[.04] text-white/50"
                      )}
                    >
                      {a.name.slice(0, 2)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-display text-[13px] font-semibold text-white">
                        {a.name}
                      </span>
                      <span className="block truncate text-[10px] text-white/40">{a.sub}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="gold-deepblue-rule my-4" />

            {/* quick scenario launcher box inside advisor sidebar */}
            <div className="rounded-xl border border-deepblue/30 bg-deepblue/[.08] p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Swords className="h-3.5 w-3.5 text-deepblue-soft" /> Have a real scenario?
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-white/50">
                Facing a high-stakes room, pitch, or exam? Deploy any mentor&apos;s brain on it.
              </p>
              <button
                type="button"
                onClick={() => setTab("war-room")}
                className="btn-deepblue mt-2.5 w-full !py-1.5 !text-xs"
              >
                Launch War Room
              </button>
            </div>

            <div className="mt-4 px-2 text-[10.5px] leading-relaxed text-white/30">
              Every advisor answers with: <span className="text-gold">METHOD</span> ·{" "}
              <span className="text-deepblue-soft">ONE DECISION</span> · next measurable step.
            </div>
          </aside>

          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <ChatBoard key={persona} persona={persona} />
          </div>
        </div>
      )}
    </>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="grid h-full place-items-center text-sm text-white/40">Loading boardroom...</div>}>
      <ChatInner />
    </Suspense>
  );
}
