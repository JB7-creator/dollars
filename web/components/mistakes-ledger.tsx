"use client";

import { useState } from "react";
import { AlertTriangle, Plus, ShieldCheck, Sparkles, Check, ArrowRight } from "lucide-react";

export type MistakeItem = {
  id: string | number;
  text: string;
  created?: string;
  kind: string;
};

export function MistakesLedger({
  memories,
  onRefresh,
}: {
  memories: MistakeItem[];
  onRefresh?: () => void;
}) {
  const [openForm, setOpenForm] = useState(false);
  const [mistake, setMistake] = useState("");
  const [trigger, setTrigger] = useState("");
  const [principle, setPrinciple] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const mistakeMemories = memories.filter((m) =>
    ["mistake", "excuse", "pattern", "relapse", "fear"].includes(m.kind.toLowerCase())
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!mistake.trim() || saving) return;

    setSaving(true);
    setMsg(null);

    try {
      const res = await fetch("/api/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mistake",
          mistake,
          trigger: trigger || "Unconscious avoidance",
          principle: principle || "Execute 1 unsexy rep immediately without negotiating with feelings.",
        }),
      });

      if (res.ok) {
        setMsg("Mistake recorded. The Board will actively interrupt you if you repeat this.");
        setMistake("");
        setTrigger("");
        setPrinciple("");
        setOpenForm(false);
        if (onRefresh) onRefresh();
      } else {
        setMsg("Failed to save mistake.");
      }
    } catch {
      setMsg("Network error.");
    } finally {
      setSaving(false);
    }
  }

  function parseMistakeText(text: string) {
    // Check if formatted like "MISTAKE: ... | TRIGGER: ... | PRINCIPLE: ..."
    if (text.includes("|")) {
      const parts = text.split("|");
      return {
        mistake: parts[0]?.replace(/^MISTAKE:\s*/i, "").trim() || text,
        trigger: parts[1]?.replace(/^(EXCUSE\/)?TRIGGER:\s*/i, "").trim(),
        principle: parts[2]?.replace(/^PRINCIPLE:\s*/i, "").trim(),
      };
    }
    return { mistake: text, trigger: undefined, principle: undefined };
  }

  return (
    <div className="panel overflow-hidden border border-red-500/30 bg-gradient-to-br from-ink-panel via-red-950/[.08] to-transparent p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[.08] pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-500/15 text-red-400">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <div>
            <span className="kicker !text-red-400">Mistake Ledger & Anti-Relapse Engine</span>
            <h3 className="font-display text-base font-semibold text-white">
              Pain + Reflection = Progress (Ray Dalio)
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpenForm(!openForm)}
          className="btn-ghost !px-3 !py-1.5 !text-xs hover:!border-red-500/50"
        >
          <Plus className="h-3.5 w-3.5 text-red-400" />
          {openForm ? "Close Form" : "Log a Mistake"}
        </button>
      </div>

      <p className="mt-2 text-xs text-white/60">
        Average people hide their mistakes and repeat them for 10 years. The top 1% log every failure, extract the root cause, and program an unbreakable rule to never make that mistake again.
      </p>

      {/* log form */}
      {openForm && (
        <form onSubmit={handleSave} className="mt-4 animate-fade-up rounded-xl border border-red-500/30 bg-black/50 p-4 space-y-3">
          <div className="font-display text-xs font-semibold text-red-300">
            Log a Failure or Avoidance Slip:
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
              1. What was the exact mistake or slip?
            </label>
            <input
              type="text"
              required
              value={mistake}
              onChange={(e) => setMistake(e.target.value)}
              placeholder="e.g. Skipped my 2-hour morning block to scroll TikTok; or Gave a 50% discount"
              className="field !border-red-500/30 !bg-black/60 text-xs focus:!border-red-500"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
              2. What was the fake excuse you told yourself?
            </label>
            <input
              type="text"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              placeholder="e.g. 'I was tired and told myself I would study at night'"
              className="field !border-white/10 !bg-black/60 text-xs focus:!border-red-500"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">
              3. The Unbreakable Rule / Principle for next time:
            </label>
            <input
              type="text"
              value={principle}
              onChange={(e) => setPrinciple(e.target.value)}
              placeholder="e.g. Phone stays in another room. Solve question 1 immediately before deciding."
              className="field !border-white/10 !bg-black/60 text-xs focus:!border-red-500"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[10px] text-white/40">
              The AI supervisor will actively enforce this rule in all chats.
            </span>
            <button
              type="submit"
              disabled={saving || !mistake.trim()}
              className="btn-deepblue !bg-red-600 hover:!bg-red-500 !py-1.5 !text-xs flex items-center gap-1.5"
            >
              {saving ? <Sparkles className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
              Lock in Principle
            </button>
          </div>
        </form>
      )}

      {msg && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-950/20 px-3 py-2 text-xs text-red-200">
          <Check className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {/* mistake list */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-[11px] text-white/40">
          <span>Active Failure Patterns & Principles ({mistakeMemories.length})</span>
          <span>Interrupted in real time</span>
        </div>

        {mistakeMemories.length === 0 ? (
          <div className="rounded-xl border border-white/[.06] bg-black/20 p-4 text-center text-xs text-white/40">
            No mistakes recorded yet. When you slip, log it here immediately so the agent can stop you next time.
          </div>
        ) : (
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {mistakeMemories.slice(0, 8).map((m) => {
              const p = parseMistakeText(m.text);
              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-red-500/20 bg-black/40 p-3 text-xs space-y-1.5 transition hover:border-red-500/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-red-300 flex items-center gap-1.5">
                      <AlertTriangle className="h-3 w-3 text-red-400" />
                      {p.mistake}
                    </span>
                    <span className="text-[9px] uppercase tracking-wider text-white/35">
                      {m.kind}
                    </span>
                  </div>

                  {p.trigger && (
                    <div className="text-[11px] text-white/50 pl-4 border-l border-white/10">
                      <strong className="text-white/70">Excuse:</strong> &ldquo;{p.trigger}&rdquo;
                    </div>
                  )}

                  {p.principle && (
                    <div className="text-[11px] text-deepblue-soft pl-4 border-l border-deepblue/40 flex items-center gap-1.5 font-medium">
                      <ArrowRight className="h-3 w-3 text-gold shrink-0" />
                      <span>{p.principle}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
