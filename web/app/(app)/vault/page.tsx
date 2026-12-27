"use client";
// ============================================================================
// THE VAULT — your private dump. Say it raw (voice or typed), the board
// judges it strictly against your recorded evidence: what it is (excuse,
// fear, obstacle, progress…), what the numbers say, how much is in your
// control, and the one measurable next step. Only you see this.
// ============================================================================
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Lock, RefreshCw, Trash2, X, ChevronDown, ChevronUp, AlertTriangle } from "lucide-react";
import { TopBar } from "@/components/rail";
import { VoiceRecorder } from "@/components/voice-recorder";
import { cn } from "@/lib/utils";
import { LABELS, type Verdict } from "@/lib/vault";

type Thought = {
  id: string;
  raw_text: string;
  source: "typed" | "speech";
  status: "inbox" | "classified" | "saved" | "dismissed";
  judgment: Verdict | null;
  created_at: string;
};

const STATUS_CHIP: Record<Thought["status"], { text: string; cls: string }> = {
  inbox: { text: "awaiting verdict", cls: "border-gold/40 bg-gold/10 text-gold-soft" },
  classified: { text: "judged", cls: "border-deepblue/40 bg-deepblue/20 text-deepblue-soft" },
  saved: { text: "saved", cls: "border-white/15 bg-white/5 text-white/50" },
  dismissed: { text: "dismissed", cls: "border-white/10 bg-white/5 text-white/35" },
};

const LABEL_CHIP: Record<(typeof LABELS)[number], string> = {
  excuse: "border-signal-red/40 bg-signal-red/10 text-signal-red",
  fear: "border-gold/40 bg-gold/10 text-gold-soft",
  "real obstacle": "border-deepblue/40 bg-deepblue/20 text-deepblue-soft",
  frustration: "border-white/20 bg-white/5 text-white/60",
  progress: "border-signal-green/40 bg-signal-green/10 text-signal-green",
  "decision fatigue": "border-gold/30 bg-gold/10 text-gold-soft",
};

function when(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" }) +
    " · " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export default function VaultPage() {
  const [text, setText] = useState("");
  const [voiceUsed, setVoiceUsed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [latest, setLatest] = useState<{ thought: Thought; verdict: Verdict | null } | null>(null);
  const [history, setHistory] = useState<Thought[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/thoughts", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `load failed (${res.status})`);
      setHistory(data.thoughts as Thought[]);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function dump() {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    setLatest(null);
    try {
      const res = await fetch("/api/thoughts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: t, source: voiceUsed ? "speech" : "typed" }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "rate_limited") throw new Error("Rate limit — wait a minute, then dump again.");
        throw new Error(data.error || `dump failed (${res.status})`);
      }
      setLatest({ thought: data.thought as Thought, verdict: (data.judgment ?? null) as Verdict | null });
      if (data.note) setNotice(String(data.note));
      setText("");
      setVoiceUsed(false);
      void load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function patch(id: string, action: "judge" | "dismiss") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/thoughts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `action failed (${res.status})`);
      setOpenId((cur) => (action === "judge" && data.thought ? data.thought.id : cur));
      void load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this dump permanently?")) return;
    try {
      const res = await fetch(`/api/thoughts?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `delete failed (${res.status})`);
      }
      setHistory((h) => h.filter((t) => t.id !== id));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <main className="flex h-screen flex-col overflow-hidden">
      <TopBar kicker="PRIVATE — ONLY YOU SEE THIS" title="The Vault" />
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-3xl">
          {/* composer */}
          <div className="panel border-gold/20 p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="kicker">Say it raw. No polish. The board handles the rest.</div>
              <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-white/30">
                <Lock className="h-3 w-3" /> private
              </span>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) dump(); }}
              rows={4}
              placeholder="What you're actually feeling. The excuse you'd normally not say out loud. The thing you keep postponing. It lands here, then the board weighs it against your numbers."
              className="field resize-y leading-relaxed"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <VoiceRecorder
                disabled={busy}
                onText={(t) => {
                  setText((cur) => (cur ? cur + " " + t : t));
                  setVoiceUsed(true);
                }}
              />
              <button onClick={dump} disabled={busy || !text.trim()} className="btn-gold">
                {busy ? "The board is weighing you…" : "Dump it. Face the verdict."}
              </button>
            </div>
            {error && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-signal-red/30 bg-signal-red/10 px-3 py-2 text-[13px] text-signal-red" role="alert">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </div>
            )}
            {notice && <p className="mt-3 text-[12px] text-gold-soft">{notice}</p>}
          </div>

          {/* latest verdict */}
          {latest && (
            <div className="mt-6 animate-fade-up">
              <VerdictCard thought={latest.thought} verdict={latest.verdict} fresh />
            </div>
          )}

          {/* history */}
          <div className="mt-8">
            <div className="kicker mb-3">Everything you have dumped</div>
            {loading ? (
              <p className="text-sm text-white/40">loading your vault…</p>
            ) : history.length === 0 ? (
              <div className="panel-soft p-6 text-center">
                <p className="text-sm text-white/45">
                  Nothing here yet. The vault is yours — say what you actually feel.
                  For direction, set it once in <Link href="/goals" className="text-gold/70 hover:underline">Goals</Link>.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((t) => (
                  <div key={t.id} className="panel-soft p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className={cn(
                        "flex-1 text-[13.5px] leading-relaxed text-navy-mist",
                        t.status === "dismissed" && "opacity-50",
                      )}>
                        {t.raw_text.length > 180 && openId !== t.id ? t.raw_text.slice(0, 180) + "…" : t.raw_text}
                      </p>
                      <div className="flex shrink-0 items-center gap-1">
                        <button onClick={() => setOpenId(openId === t.id ? null : t.id)} className="rounded p-1.5 text-white/40 hover:bg-white/5 hover:text-white" title="expand">
                          {openId === t.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", STATUS_CHIP[t.status].cls)}>
                        {STATUS_CHIP[t.status].text}
                      </span>
                      <span className="text-[10px] text-white/30">{when(t.created_at)} · {t.source === "speech" ? "dictated" : "typed"}</span>
                      <span className="ml-auto flex items-center gap-1">
                        {(t.status === "inbox" || t.status === "classified") && (
                          <button onClick={() => patch(t.id, "judge")} disabled={busy} className="btn-ghost px-2.5 py-1 text-[11px]">
                            <RefreshCw className="h-3 w-3" /> {t.status === "classified" ? "Re-judge" : "Judge"}
                          </button>
                        )}
                        {t.status !== "dismissed" && (
                          <button onClick={() => patch(t.id, "dismiss")} disabled={busy} className="btn-ghost px-2.5 py-1 text-[11px]" title="close without a verdict">
                            <X className="h-3 w-3" />
                          </button>
                        )}
                        <button onClick={() => remove(t.id)} className="btn-ghost px-2.5 py-1 text-[11px] text-signal-red/70" title="delete">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    </div>
                    {openId === t.id && <VerdictCard thought={t} verdict={t.judgment} />}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function VerdictCard({ thought, verdict, fresh }: { thought: Thought; verdict: Verdict | null; fresh?: boolean }) {
  if (!verdict) {
    return (
      <div className={cn("panel-soft p-5", fresh && "border-gold/25")}>
        <div className="kicker mb-2">{fresh ? "Saved" : "Awaiting verdict"}</div>
        <p className="text-[13px] text-white/45">
          The dump is stored. The judge could not be reached — press <strong className="text-gold-soft">Judge</strong> to weigh it.
        </p>
      </div>
    );
  }
  return (
    <div className="panel border-gold/25 p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="kicker">The verdict</span>
        <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", LABEL_CHIP[verdict.label])}>
          {verdict.label}
        </span>
        <span className="ml-auto flex items-center gap-2" title="how much of this is in your control">
          <span className="text-[10px] uppercase tracking-wider text-white/40">in your control</span>
          <span className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
            <span
              className="block h-full rounded-full bg-gold"
              style={{ width: `${verdict.accountability_pct}%` }}
            />
          </span>
          <span className="text-[11px] font-semibold text-gold-soft">{verdict.accountability_pct}%</span>
        </span>
      </div>
      <p className="prose-boss whitespace-pre-wrap text-[14px]">{verdict.verdict}</p>
      <div className="mt-4 border-l-2 border-deepblue/40 pl-3">
        <div className="kicker mb-1 text-[10px]">What your recorded evidence says</div>
        <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-navy-mist">{verdict.what_evidence_says}</p>
      </div>
      <div className="mt-4 rounded-lg border border-deepblue/30 bg-deepblue/10 p-3.5">
        <div className="kicker mb-2 text-[10px]">Next measurable step</div>
        <div className="grid gap-2 text-[13px] text-navy-mist sm:grid-cols-3">
          <div><span className="text-white/40">What: </span>{verdict.next_step.what}</div>
          <div><span className="text-white/40">By when: </span>{verdict.next_step.by_when}</div>
          <div><span className="text-white/40">Proof: </span>{verdict.next_step.proof}</div>
        </div>
      </div>
      <p className="mt-3 text-[10px] text-white/25">
        judged {when(thought.created_at)} · never a diagnosis — accountability, not treatment
      </p>
    </div>
  );
}
