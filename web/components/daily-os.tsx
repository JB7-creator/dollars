"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Flame, RefreshCw, Compass, Send } from "lucide-react";
import { DAILY_10H_SCHEDULE, SKILL_TRACKS, type ScheduleSlot } from "@/lib/skills-data";
import { cn } from "@/lib/utils";

type SlotStatus = "pending" | "done" | "skipped";
type LocalDayState = {
  date: string;
  statuses: Record<string, SlotStatus>;
  proofs: Record<string, string>;
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

const STORAGE_KEY = "boss_daily_10h_v1";

export function DailyOS({ onSaved }: { onSaved?: () => void }) {
  const [dayState, setDayState] = useState<LocalDayState>({
    date: todayKey(),
    statuses: {},
    proofs: {},
  });
  const [activeProofSlot, setActiveProofSlot] = useState<string | null>(null);
  const [proofDraft, setProofDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [replanNote, setReplanNote] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalDayState;
        if (parsed.date === todayKey()) setDayState(parsed);
      }
    } catch {
      /* ignore localStorage errors */
    }
  }, []);

  function persist(next: LocalDayState) {
    setDayState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  async function completeSlot(slot: ScheduleSlot, proofText: string) {
    const cleanProof = proofText.trim();
    if (!cleanProof) return;
    setBusy(true);
    const next: LocalDayState = {
      date: todayKey(),
      statuses: { ...dayState.statuses, [slot.key]: "done" },
      proofs: { ...dayState.proofs, [slot.key]: cleanProof },
    };
    persist(next);

    const doneCount = Object.values(next.statuses).filter((s) => s === "done").length;
    try {
      await Promise.all([
        fetch("/api/write", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "day",
            planned: DAILY_10H_SCHEDULE.length,
            executed: doneCount,
            note: `${slot.title}: ${cleanProof}`,
          }),
        }),
        fetch("/api/write", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "rep",
            track: slot.track === "video_editing" ? "design" : slot.track === "ai_training" ? "pitch" : slot.track === "python" ? "code" : "content",
            count: 1,
          }),
        }),
        fetch("/api/write", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "memory",
            kind: "proof",
            text: `[${todayKey()} ${slot.start}-${slot.end}] ${slot.title} -> PROOF: ${cleanProof}`,
          }),
        }),
      ]);
      onSaved?.();
    } finally {
      setActiveProofSlot(null);
      setProofDraft("");
      setBusy(false);
    }
  }

  function skipAndReplan(slot: ScheduleSlot) {
    const next: LocalDayState = {
      ...dayState,
      statuses: { ...dayState.statuses, [slot.key]: "skipped" },
    };
    persist(next);
    const remaining = DAILY_10H_SCHEDULE.filter(
      (s) => next.statuses[s.key] !== "done" && next.statuses[s.key] !== "skipped",
    );
    if (remaining.length > 0) {
      const top = remaining[0];
      setReplanNote(
        `Skipped "${slot.title}". Adaptive Re-Plan: Do NOT spiral. Move immediately to "${top.title}" (${top.hours}h) and ship 1 concrete proof artifact to protect today's streak.`,
      );
    } else {
      setReplanNote("All slots closed for today. Run the Evening Audit in Board Room before sleeping.");
    }
  }

  const doneCount = DAILY_10H_SCHEDULE.filter((s) => dayState.statuses[s.key] === "done").length;
  const hoursDone = DAILY_10H_SCHEDULE.filter((s) => dayState.statuses[s.key] === "done").reduce(
    (sum, s) => sum + s.hours,
    0,
  );
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);

  return (
    <div className="space-y-4">
      {/* 10-Hour Time-Blocked Scheduler */}
      <div className="panel border border-gold/25 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[.08] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold/15 text-gold">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <div className="kicker">10-Hour Post-Exam OS</div>
              <h3 className="font-display text-base font-semibold text-white">
                Today&apos;s Time-Blocked Schedule ({hoursDone.toFixed(1)} / 10.5 hrs shipped)
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip">{doneCount}/{DAILY_10H_SCHEDULE.length} blocks proved</span>
            <Link href="/skills" className="btn-ghost !py-1 !text-xs">
              <Compass className="h-3.5 w-3.5 text-deepblue-soft" /> Skill Roadmap & URLs
            </Link>
          </div>
        </div>

        {replanNote ? (
          <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-deepblue/40 bg-deepblue/15 px-3.5 py-2.5 text-xs text-deepblue-soft">
            <div className="flex items-start gap-2">
              <RefreshCw className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{replanNote}</span>
            </div>
            <button onClick={() => setReplanNote(null)} className="text-[11px] text-white/50 hover:text-white">
              Dismiss
            </button>
          </div>
        ) : null}

        <div className="mt-4 space-y-2.5">
          {DAILY_10H_SCHEDULE.map((slot) => {
            const st = dayState.statuses[slot.key] ?? "pending";
            const proof = dayState.proofs[slot.key];
            const isEditing = activeProofSlot === slot.key;

            return (
              <div
                key={slot.key}
                className={cn(
                  "rounded-xl border p-3.5 transition",
                  st === "done"
                    ? "border-signal-green/35 bg-signal-green/[.06]"
                    : st === "skipped"
                    ? "border-white/5 bg-black/20 opacity-55"
                    : "border-white/10 bg-white/[.02] hover:border-gold/30",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="rounded-lg bg-black/40 px-2.5 py-1 font-mono text-xs text-gold">
                      {slot.start}–{slot.end}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-white">{slot.title}</div>
                      <div className="text-xs text-white/50">{slot.goal}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {st === "done" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-signal-green/20 px-2.5 py-1 text-[11px] font-medium text-signal-green">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Proved
                      </span>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setActiveProofSlot(isEditing ? null : slot.key);
                            setProofDraft("");
                          }}
                          disabled={busy}
                          className="btn-gold !px-3 !py-1 !text-xs"
                        >
                          Log Proof
                        </button>
                        {st !== "skipped" ? (
                          <button
                            onClick={() => skipAndReplan(slot)}
                            disabled={busy}
                            className="btn-ghost !px-2.5 !py-1 !text-xs text-white/45"
                          >
                            Missed → Re-plan
                          </button>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>

                {proof ? (
                  <div className="mt-2 rounded-lg bg-black/30 px-3 py-1.5 font-mono text-[11px] text-signal-green/90">
                    PROOF: {proof}
                  </div>
                ) : null}

                {isEditing ? (
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={proofDraft}
                      onChange={(e) => setProofDraft(e.target.value)}
                      placeholder="What did you actually ship? (e.g. GitHub commit, 45s CapCut export, 5 Vector One DMs, Alignerr test)"
                      className="field flex-1 text-xs"
                    />
                    <button
                      onClick={() => completeSlot(slot, proofDraft)}
                      disabled={busy || !proofDraft.trim()}
                      className="btn-gold shrink-0 !px-3 !py-1.5 !text-xs"
                    >
                      <Send className="h-3.5 w-3.5" /> Save Proof
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Daily Skill Drills (Engaging you with your 4 tracks) */}
      <div className="panel border border-deepblue/30 p-5">
        <div className="flex items-center justify-between border-b border-white/[.08] pb-3">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-gold" />
            <div>
              <div className="kicker !text-deepblue-soft">Daily Skill Engagement</div>
              <h3 className="font-display text-sm font-semibold text-white">
                Today&apos;s Non-Negotiable Micro-Drills (No Passive Watching)
              </h3>
            </div>
          </div>
          <Link href="/chat" className="text-xs text-gold hover:underline">
            Ask Board for help →
          </Link>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {SKILL_TRACKS.map((t) => {
            const drill = t.dailyDrills[dayOfYear % t.dailyDrills.length];
            return (
              <div key={t.id} className="rounded-xl border border-white/10 bg-black/25 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gold">{t.name}</span>
                  <span className="text-[10px] text-white/40">{t.roleModels[0]?.name}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-white/80">{drill}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
