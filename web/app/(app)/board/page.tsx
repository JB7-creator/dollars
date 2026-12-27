"use client";
// ============================================================================
// INTELLIGENCE BOARD (brief §13.7) — ask one question, get ONE coherent
// recommendation synthesized from the relevant intelligence lenses, with
// honest evidence labels and a measurable next step.
// ============================================================================
import { useState } from "react";
import Link from "next/link";
import { Compass, Brain, ArrowRight, AlertTriangle } from "lucide-react";
import { TopBar } from "@/components/rail";
import { cn } from "@/lib/utils";

type LensNote = { lens_id: string; contribution: string; principle_used: string; attribution: "verbatim" | "paraphrase" | "interpretation" };
type EvidenceLabel = { claim: string; label: "recorded-data" | "sourced-principle" | "interpretation" | "hypothesis" };
type Synthesis = {
  headline: string;
  decision: string;
  reasoning: string;
  lens_notes: LensNote[];
  tradeoffs: string;
  next_step: { what: string; by_when: string; proof: string };
  evidence_labels: EvidenceLabel[];
  confidence: "low" | "medium" | "high";
  would_change_answer: string;
};
type Result = { synthesis: Synthesis; lenses: { id: string; name: string; matched: string[] }[] };

const LABEL_STYLES: Record<EvidenceLabel["label"], string> = {
  "recorded-data": "border-signal-green/40 bg-signal-green/10 text-signal-green",
  "sourced-principle": "border-gold/30 bg-gold/10 text-gold-soft",
  interpretation: "border-deepblue/40 bg-deepblue/20 text-deepblue-soft",
  hypothesis: "border-white/15 bg-white/5 text-white/50",
};

export default function BoardPage() {
  const [message, setMessage] = useState("");
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function ask(question?: string) {
    const msg = (question ?? message).trim();
    if (!msg || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, full }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "rate_limited") throw new Error("Rate limit reached — wait a minute and ask again.");
        throw new Error(data.error || `request failed (${res.status})`);
      }
      setResult(data as Result);
      setMessage("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex h-screen flex-col overflow-hidden">
      <TopBar kicker="SEVEN LENSES, ONE ANSWER" title="Intelligence Board" />
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-3xl">
          {/* ask panel */}
          <div className="panel p-5">
            <div className="kicker mb-2">What decision are you facing?</div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask();
              }}
              rows={3}
              placeholder="e.g. Should I start the marketplace mobile app now, or push MNUC to 1,000 users first?"
              className="field resize-y leading-relaxed"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-white/55">
                <input
                  type="checkbox"
                  checked={full}
                  onChange={(e) => setFull(e.target.checked)}
                  className="h-4 w-4 accent-[#D4AF37]"
                />
                Run the full board (all seven lenses)
              </label>
              <button onClick={() => ask()} disabled={busy || !message.trim()} className="btn-gold">
                <Brain className="h-4 w-4" />
                {busy ? "The board is thinking…" : full ? "Convene the full board" : "Get the board's answer"}
              </button>
            </div>
            {error && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-signal-red/30 bg-signal-red/10 px-3 py-2 text-[13px] text-signal-red" role="alert">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* result */}
          {result ? (
            <div className="mt-6 space-y-4 animate-fade-up">
              <div className="flex flex-wrap items-center gap-2">
                <span className="kicker">Lenses consulted:</span>
                {result.lenses.map((l) => (
                  <span key={l.id} className="chip" title={l.matched.length ? `matched: ${l.matched.join(", ")}` : "full board"}>
                    {l.name}
                  </span>
                ))}
                <span className={cn(
                  "ml-auto rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider",
                  result.synthesis.confidence === "high" && "border-signal-green/40 bg-signal-green/10 text-signal-green",
                  result.synthesis.confidence === "medium" && "border-gold/30 bg-gold/10 text-gold-soft",
                  result.synthesis.confidence === "low" && "border-signal-red/30 bg-signal-red/10 text-signal-red",
                )}>
                  {result.synthesis.confidence} confidence
                </span>
              </div>

              <div className="panel border-gold/25 p-5">
                <div className="kicker mb-2">The decision</div>
                <h2 className="headline text-xl leading-snug">{result.synthesis.headline}</h2>
                <p className="prose-boss mt-3 whitespace-pre-wrap text-[14px]">{result.synthesis.decision}</p>
              </div>

              <div className="panel-soft p-5">
                <div className="kicker mb-2">Reasoning</div>
                <p className="prose-boss whitespace-pre-wrap text-[13.5px]">{result.synthesis.reasoning}</p>
              </div>

              {result.synthesis.lens_notes.length > 0 && (
                <div className="panel-soft p-5">
                  <div className="kicker mb-3">How each lens contributed</div>
                  <div className="space-y-3">
                    {result.synthesis.lens_notes.map((n, i) => (
                      <div key={i} className="border-l-2 border-gold/30 pl-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-[13px] font-semibold text-white">{n.lens_id}</span>
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-white/50">
                            {n.attribution}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-navy-mist">{n.contribution}</p>
                        <p className="mt-0.5 text-[11px] text-white/35">principle: {n.principle_used}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="panel-soft p-5">
                  <div className="kicker mb-2">Trade-offs & counterarguments</div>
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-navy-mist">{result.synthesis.tradeoffs}</p>
                </div>
                <div className="panel-soft p-5">
                  <div className="kicker mb-2">What would change this answer</div>
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-navy-mist">{result.synthesis.would_change_answer}</p>
                </div>
              </div>

              <div className="panel border-deepblue/30 p-5">
                <div className="kicker mb-2">Next measurable step</div>
                <div className="grid gap-2 text-[13.5px] text-navy-mist sm:grid-cols-3">
                  <div><span className="text-white/40">What: </span>{result.synthesis.next_step.what}</div>
                  <div><span className="text-white/40">By when: </span>{result.synthesis.next_step.by_when}</div>
                  <div><span className="text-white/40">Proof: </span>{result.synthesis.next_step.proof}</div>
                </div>
              </div>

              {result.synthesis.evidence_labels.length > 0 && (
                <div className="panel-soft p-5">
                  <div className="kicker mb-3">Evidence labels (every claim, classified)</div>
                  <div className="flex flex-wrap gap-2">
                    {result.synthesis.evidence_labels.map((e, i) => (
                      <span key={i} className={cn("rounded-full border px-3 py-1 text-[11px]", LABEL_STYLES[e.label])}>
                        {e.claim.length > 60 ? e.claim.slice(0, 60) + "…" : e.claim} · {e.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            !busy && (
              <div className="mt-8 text-center">
                <Compass className="mx-auto mb-3 h-8 w-8 text-gold/50" />
                <p className="text-sm text-white/45">
                  Ask about a real decision. Everyday questions consult the 1–2 most relevant lenses;
                  tick <em>full board</em> for major strategic calls.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {["Should I start another project while MNUC is unfinished?",
                    "Which skill deserves my next 100 hours?",
                    "How do I get my first paying client?"].map((q) => (
                    <button key={q} onClick={() => { setMessage(q); ask(q); }} className="btn-ghost text-[12px]">
                      {q} <ArrowRight className="h-3 w-3" />
                    </button>
                  ))}
                </div>
                <p className="mt-6 text-[11px] text-white/30">
                  Your goals, tracks and recorded numbers feed every answer.{" "}
                  <Link href="/goals" className="text-gold/70 underline-offset-2 hover:underline">Set your direction first</Link> for sharper verdicts.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </main>
  );
}
