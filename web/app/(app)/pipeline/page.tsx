"use client";

import { useEffect, useState } from "react";
import { Play, RefreshCw } from "lucide-react";
import type { BossState } from "@/lib/types";
import { PipelineStrip, Brief } from "@/components/pipeline";
import { TopBar } from "@/components/rail";
import { pipelineStages, gateNote } from "@/lib/pipeline-view";

export default function PipelinePage() {
  const [state, setState] = useState<BossState | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  async function load() {
    const res = await fetch("/api/state", { cache: "no-store" });
    const data = await res.json();
    if (!data.error) setState(data as BossState);
  }
  useEffect(() => {
    load();
  }, []);

  async function run(stage: string) {
    setBusy(true);
    const res = await fetch("/api/pipeline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    });
    const data = await res.json();
    setLog((l) => [`$ opencode run pipeline ${stage} -> ${JSON.stringify(data).slice(0, 300)}`, ...l].slice(0, 12));
    await load();
    setBusy(false);
  }

  if (!state) return <div className="grid h-full place-items-center text-sm text-white/40">Loading…</div>;

  return (
    <>
      <TopBar
        kicker="Automation"
        title="Pipeline"
        right={
          <button onClick={load} className="btn-ghost">
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        }
      />
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        <div className="panel p-5">
          <div className="kicker">Stages — each has a verifiable gate</div>
          <div className="mt-3">
            <PipelineStrip stages={pipelineStages(state)} onRun={run} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => run("morning")} disabled={busy} className="btn-gold">
              <Play className="h-3.5 w-3.5" /> Run morning (sync + plan)
            </button>
            <button onClick={() => run("evening")} disabled={busy} className="btn-ghost">
              Run evening (reps + scorecard)
            </button>
            <button onClick={() => run("week")} disabled={busy} className="btn-ghost">
              Run weekly board review
            </button>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Brief
            title="Morning brief"
            body={state.plans?.morning?.text ?? ""}
            empty="Not generated yet — run the morning gate."
          />
          <Brief
            title="Evening scorecard"
            body={state.plans?.evening?.text ?? ""}
            empty="Not generated yet — run the evening gate."
          />
          <Brief
            title="Weekly board review"
            body={state.plans?.week?.text ?? ""}
            empty="Not generated yet — run the weekly review."
          />
        </div>

        <div className="panel p-4">
          <div className="kicker mb-2">Run log</div>
          <div className="space-y-1 font-mono text-[11px] text-white/50">
            {log.length ? log.map((l, i) => <div key={i}>{l}</div>) : <div>No runs yet.</div>}
          </div>
        </div>
      </div>
    </>
  );
}
