"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  RefreshCw,
  Compass,
  Send,
} from "lucide-react";
import {
  DAILY_10H_SCHEDULE,
  DAILY_SPRINT_HOURS,
  SKILL_TRACKS,
  type ScheduleSlot,
} from "@/lib/skills-data";
import { todayKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

/**
 * Server shape returned by GET/POST /api/schedule (mirrors lib/store ScheduleBlock;
 * redeclared here so the client never imports server-side store code).
 */
type BlockStatus = "pending" | "done" | "skipped" | "replanned";
type ScheduleBlock = {
  id: string;
  d: string;
  slot_key: string;
  start_time: string;
  end_time: string;
  track: string;
  title: string;
  status: BlockStatus;
  proof: string;
};

const SLOT_ERROR_MSG = "Could not save — try again";

/** Static curriculum info (goal, hours) joined onto server blocks by slot_key. */
const STATIC_BY_KEY = new Map<string, ScheduleSlot>(
  DAILY_10H_SCHEDULE.map((s) => [s.key, s]),
);

export function DailyOS({ onSaved }: { onSaved?: () => void }) {
  // Server-confirmed blocks for today. null = still loading; [] = no plan yet.
  const [blocks, setBlocks] = useState<ScheduleBlock[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const [activeProofSlot, setActiveProofSlot] = useState<string | null>(null);
  const [proofDraft, setProofDraft] = useState("");
  // One verified write in flight at a time (keyed by slot_key) — prevents
  // concurrent writes from racing the day-log executed count.
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [slotErrors, setSlotErrors] = useState<Record<string, string>>({});
  const [dayWarning, setDayWarning] = useState(false);
  const [replanNote, setReplanNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      // Local date (lib/dates), matching what the user means by "today" —
      // never UTC via toISOString.
      const res = await fetch(`/api/schedule?d=${todayKey()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`schedule fetch failed (${res.status})`);
      const data = (await res.json()) as { d: string; blocks: ScheduleBlock[] };
      setBlocks(Array.isArray(data.blocks) ? data.blocks : []);
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /** POST the default sprint to /api/schedule, then render the SERVER response. */
  async function generatePlan() {
    setGenerating(true);
    setGenerateError(null);
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          d: todayKey(),
          blocks: DAILY_10H_SCHEDULE.map((s) => ({
            slot_key: s.key,
            start_time: s.start,
            end_time: s.end,
            track: s.track,
            title: s.title,
            status: "pending",
            proof: "",
          })),
        }),
      });
      if (!res.ok) throw new Error(`plan save failed (${res.status})`);
      const data = (await res.json()) as { ok: boolean; d: string; blocks: ScheduleBlock[] };
      setBlocks(data.blocks);
    } catch (e) {
      setGenerateError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  }

  /**
   * VERIFIED completion write. Order matters and is the whole point:
   *   1. POST /api/write (action "schedule_block") — nothing changes in the UI yet.
   *   2. ONLY on 2xx reflect the new status/proof in local state.
   *   3. Then update the day-level daily_blocks rollup (planned/executed) via
   *      action "day". If THAT fails, warn — the slot itself stays done.
   * On failure the slot stays pending and an inline error is shown. Never
   * marked locally first.
   */
  async function writeSlotStatus(block: ScheduleBlock, status: "done" | "skipped", proof: string) {
    if (busySlot) return;
    setBusySlot(block.slot_key);
    setDayWarning(false);
    setSlotErrors((prev) => {
      if (!(block.slot_key in prev)) return prev;
      const next = { ...prev };
      delete next[block.slot_key];
      return next;
    });

    try {
      const res = await fetch("/api/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "schedule_block", id: block.id, status, proof }),
      });
      if (!res.ok) throw new Error(SLOT_ERROR_MSG);

      // Confirmed by the server — now (and only now) update the UI.
      const confirmed: ScheduleBlock = { ...block, status, proof };
      const current = blocks ?? [];
      const nextList = current.map((b) => (b.id === block.id ? confirmed : b));
      setBlocks(nextList);

      // Day rollup: count only slots the SERVER confirmed as done.
      const planned = nextList.length;
      const executed = nextList.filter((b) => b.status === "done").length;
      try {
        const dayRes = await fetch("/api/write", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "day", planned, executed, note: "" }),
        });
        if (!dayRes.ok) throw new Error();
      } catch {
        // The block write was verified — only the rollup failed. Warn, don't undo.
        setDayWarning(true);
      }

      if (status === "skipped") {
        const remaining = nextList.filter((b) => b.status !== "done" && b.status !== "skipped");
        if (remaining.length > 0) {
          const top = remaining[0];
          const topHours = STATIC_BY_KEY.get(top.slot_key)?.hours;
          setReplanNote(
            `Skipped "${block.title}". Adaptive Re-Plan: Do NOT spiral. Move immediately to "${top.title}" (${topHours ?? "?"}h) and ship 1 concrete proof artifact to protect today's streak.`,
          );
        } else {
          setReplanNote("All slots closed for today. Run the Evening Audit in Board Room before sleeping.");
        }
      }

      onSaved?.();
    } catch (e) {
      setSlotErrors((prev) => ({ ...prev, [block.slot_key]: (e as Error).message || SLOT_ERROR_MSG }));
    } finally {
      setBusySlot(null);
    }
  }

  function completeSlot(block: ScheduleBlock, proofText: string) {
    const cleanProof = proofText.trim();
    if (!cleanProof) return;
    void writeSlotStatus(block, "done", cleanProof);
  }

  function skipAndReplan(block: ScheduleBlock) {
    void writeSlotStatus(block, "skipped", block.proof ?? "");
  }

  const doneCount = (blocks ?? []).filter((b) => b.status === "done").length;
  const hoursDone = (blocks ?? []).reduce(
    (sum, b) => (b.status === "done" ? sum + (STATIC_BY_KEY.get(b.slot_key)?.hours ?? 0) : sum),
    0,
  );
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);

  // Phase: server data drives everything.
  const isLoading = blocks === null && loadError === null;
  const isLoadError = loadError !== null;
  const isEmpty = blocks !== null && blocks.length === 0;

  return (
    <div className="space-y-4">
      {/* 10.5-Hour Time-Blocked Scheduler (honest total — data sums to 10.5h) */}
      <div className="panel border border-gold/25 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[.08] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold/15 text-gold">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <div className="kicker">{DAILY_SPRINT_HOURS.toFixed(1)}-Hour Sprint · Post-Exam OS</div>
              <h3 className="font-display text-base font-semibold text-white">
                Today&apos;s Time-Blocked Schedule ({hoursDone.toFixed(1)} / {DAILY_SPRINT_HOURS.toFixed(1)} hrs shipped)
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip">{doneCount}/{(blocks ?? []).length} blocks proved</span>
            <Link href="/skills" className="btn-ghost !py-1 !text-xs">
              <Compass className="h-3.5 w-3.5 text-deepblue-soft" /> Skill Roadmap & URLs
            </Link>
          </div>
        </div>

        {dayWarning ? (
          <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-gold/40 bg-gold/10 px-3.5 py-2.5 text-xs text-gold">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>Block saved and proved, but the day log not saved — today&apos;s planned/executed rollup may lag until your next verified block.</span>
            </div>
            <button onClick={() => setDayWarning(false)} className="text-[11px] text-white/50 hover:text-white">
              Dismiss
            </button>
          </div>
        ) : null}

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

        {isLoading ? (
          <div className="mt-4 space-y-2.5">
            <div className="animate-pulse text-xs text-white/40">loading plan…</div>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[64px] animate-pulse rounded-xl bg-white/[.04]" />
            ))}
          </div>
        ) : null}

        {isLoadError ? (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span role="alert">Could not load today&apos;s plan{loadError ? `: ${loadError}` : ""}</span>
              <button
                onClick={() => void load()}
                className="btn-ghost !px-3 !py-1 !text-xs text-red-300 hover:!border-red-500/50"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          </div>
        ) : null}

        {isEmpty ? (
          <div className="mt-4 rounded-xl border border-white/10 bg-black/20 px-4 py-6 text-center">
            <p className="text-sm text-white/70">No plan for today yet.</p>
            <p className="mt-1 text-xs text-white/40">
              Generate the {DAILY_SPRINT_HOURS.toFixed(1)}-hour sprint and start shipping proof.
            </p>
            <button
              onClick={() => void generatePlan()}
              disabled={generating}
              className="btn-gold mt-3 !px-4 !py-1.5 !text-xs"
            >
              {generating ? "Generating…" : "Generate today's plan"}
            </button>
            {generateError ? (
              <div role="alert" className="mt-2 text-[11px] text-red-300">
                {generateError} — check your connection and try again.
              </div>
            ) : null}
          </div>
        ) : null}

        {!isLoading && !isLoadError && !isEmpty ? (
          <div className="mt-4 space-y-2.5">
            {(blocks ?? []).map((block) => {
              const st: "pending" | "done" | "skipped" =
                block.status === "done" || block.status === "skipped" ? block.status : "pending";
              const staticSlot = STATIC_BY_KEY.get(block.slot_key);
              const isEditing = activeProofSlot === block.slot_key;
              const slotError = slotErrors[block.slot_key];

              return (
                <div
                  key={block.id}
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
                        {block.start_time}–{block.end_time}
                      </span>
                      <div>
                        <div className="text-sm font-medium text-white">{block.title}</div>
                        {staticSlot?.goal ? (
                          <div className="text-xs text-white/50">{staticSlot.goal}</div>
                        ) : null}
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
                              setActiveProofSlot(isEditing ? null : block.slot_key);
                              setProofDraft("");
                            }}
                            disabled={busySlot !== null}
                            className="btn-gold !px-3 !py-1 !text-xs"
                          >
                            Log Proof
                          </button>
                          {st !== "skipped" ? (
                            <button
                              onClick={() => skipAndReplan(block)}
                              disabled={busySlot !== null}
                              className="btn-ghost !px-2.5 !py-1 !text-xs text-white/45"
                            >
                              Missed → Re-plan
                            </button>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>

                  {block.proof ? (
                    <div className="mt-2 rounded-lg bg-black/30 px-3 py-1.5 font-mono text-[11px] text-signal-green/90">
                      PROOF: {block.proof}
                    </div>
                  ) : null}

                  {slotError ? (
                    <div role="alert" className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-300">
                      {slotError}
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
                        onClick={() => completeSlot(block, proofDraft)}
                        disabled={busySlot !== null || !proofDraft.trim()}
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
        ) : null}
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
