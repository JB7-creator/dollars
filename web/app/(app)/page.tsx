"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Zap, GraduationCap, MessageSquarePlus, Swords } from "lucide-react";
import type { BossState } from "@/lib/types";
import type { Goal } from "@/lib/dolas-store";
import { Ring, StatCard, Heatmap } from "@/components/metrics";
import { PipelineStrip, Brief } from "@/components/pipeline";
import { BrutalTruth, RepBar } from "@/components/truth";
import { SpeedEngine } from "@/components/speed-engine";
import { DailyOS } from "@/components/daily-os";
import { MistakesLedger } from "@/components/mistakes-ledger";
import { pipelineStages } from "@/lib/pipeline-view";
import { TopBar } from "@/components/rail";

export default function DashboardPage() {
  const [state, setState] = useState<BossState | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      const data = await res.json();
      if (data.error) setErr(data.error);
      else setState(data as BossState);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function runStage(key: string) {
    setBusy(true);
    await fetch("/api/pipeline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: key }),
    });
    await load();
    setBusy(false);
  }

  if (err)
    return (
      <div className="p-10">
        <div className="panel p-6 text-sm text-signal-red">Bridge error: {err}</div>
      </div>
    );

  if (!state)
    return <div className="grid h-full place-items-center text-sm text-white/40">Loading state…</div>;

  const { kpi, profile } = state;
  const days = (state.daily ?? []).map((r) => ({
    d: r.d,
    pct: r.planned > 0 ? Math.min(100, (r.executed / r.planned) * 100) : r.executed > 0 ? 100 : 0,
  }));

  const nextExam = (state.exams ?? []).find((e) => e.exam_date && new Date(e.exam_date) >= new Date());
  const daysToExam = nextExam?.exam_date
    ? Math.ceil((new Date(nextExam.exam_date).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <>
      <TopBar
        kicker={new Date().toDateString()}
        title={profile.name ? `${profile.name}'s command center` : "Command center"}
        right={
          <button onClick={load} className="btn-ghost" disabled={busy}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        }
      />
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        {/* hero: the one problem + identity */}
        <div className="relative overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/[.12] via-deepblue/[.08] to-transparent p-5 shadow-card">
          <div className="flex items-center justify-between">
            <div className="kicker">The one problem</div>
            <div className="flex items-center gap-1.5">
              <span className="chip-deepblue text-[10px]">Top 1% Trajectory</span>
              <span className="chip text-[10px]">Hormozi Reps</span>
            </div>
          </div>
          <h2 className="mt-1.5 max-w-3xl font-serif text-2xl leading-snug text-white">
            {state.one_problem || profile.one_problem || "No problem set — pick one, today."}
          </h2>
          <p className="mt-2 text-xs text-white/50">
            One problem at a time. Speed beats hesitation. Everything else is noise until this moves.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/chat?mode=war-room" className="btn-deepblue inline-flex shadow-glowBlue">
              <Swords className="h-3.5 w-3.5" /> Scenario War Room
            </Link>
            <Link href="/chat" className="btn-gold inline-flex">
              <MessageSquarePlus className="h-3.5 w-3.5" /> Talk to the board — 1 on 1
            </Link>
            <button onClick={() => runStage("morning")} className="btn-ghost inline-flex hover:!border-deepblue/40 hover:!text-deepblue-soft" disabled={busy}>
              <Zap className="h-3.5 w-3.5 text-deepblue-soft" /> Run morning gate
            </button>
            {daysToExam !== null ? (
              <Link href="/study" className="btn-ghost inline-flex hover:!border-gold/40">
                <GraduationCap className="h-3.5 w-3.5 text-gold" /> {daysToExam} days to {nextExam!.subject}
              </Link>
            ) : null}
            <Link href="/profile" className="btn-ghost inline-flex">
              Profile
            </Link>
          </div>
        </div>

        {/* where am I going — active annual goals */}
        <DirectionPanel />

        {/* headline metrics */}
        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr_1fr_1fr]">
          <div className="panel flex items-center px-4 py-3.5 border-white/10 hover:border-sky/20 transition">
            <Ring value={kpi.week_execution_pct} label="Week execution" note="North Star" size={84} />
          </div>
          <StatCard label="Streak" value={`${kpi.streak}d`} sub="consecutive kept days" accent />
          <StatCard
            label="Reps this week"
            value={kpi.reps_total}
            sub={Object.entries(kpi.reps_by_track).map(([k, v]) => `${k}:${v}`).join(" ") || "none"}
          />
          <StatCard
            label="Revenue"
            value={`$${kpi.revenue_total.toFixed(0)}`}
            sub="paid outcomes"
          />
        </div>

        {/* 10-hour post-exam scheduler + daily skill drills */}
        <DailyOS onSaved={load} />

        {/* speed-to-outcome & 1% mental models */}
        <SpeedEngine />

        {/* brutal truth engine */}
        <BrutalTruth state={state} />

        {/* mistake ledger & anti-relapse engine (Ray Dalio formula) */}
        <MistakesLedger memories={state.memories} onRefresh={load} />

        {/* pipeline */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <div className="kicker">Pipeline</div>
            <div className="text-[11px] text-white/30">each gate is verifiable — it only turns gold when it actually ran</div>
          </div>
          <PipelineStrip stages={pipelineStages(state)} onRun={runStage} />
        </div>

        {/* briefs */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Brief
            title="Morning brief — DRILL"
            body={state.plans?.morning?.text ?? ""}
            empty="Not generated yet — run the morning gate."
          />
          <Brief
            title="Evening scorecard — MIRROR"
            body={state.plans?.evening?.text ?? ""}
            empty="Not generated yet — run the evening gate."
          />
        </div>

        {/* heatmap + reps + memory */}
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="panel p-4">
            <div className="kicker mb-3">Last 5 weeks — execution</div>
            <Heatmap days={days} />
            <div className="mt-3 flex gap-3 text-[10px] text-white/35">
              <span className="flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-sm bg-gold/10" /> {"<60%"}
              </span>
              <span className="flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-sm bg-gold/30" /> 60–99%
              </span>
              <span className="flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-sm bg-gold/55" /> 100%
              </span>
            </div>
            <div className="gold-rule my-4" />
            <div className="mb-3 flex items-center justify-between">
              <div className="kicker">Log today</div>
              <Link href="/study" className="text-[11px] text-gold/70 hover:text-gold">
                study blocks →
              </Link>
            </div>
            <TodayLogger onDone={load} />
          </div>

          <div className="space-y-4">
            <RepBar byTrack={kpi.reps_by_track} />
            <div className="panel p-4">
              <div className="kicker mb-2">What I remember ({state.memories.length})</div>
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {state.memories.slice(0, 10).map((m) => (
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
        </div>
      </div>
    </>
  );
}

function TodayLogger({ onDone }: { onDone: () => void }) {
  const [planned, setPlanned] = useState(0);
  const [done, setDone] = useState(0);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function save() {
    setSaving(true);
    await fetch("/api/write", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "day", planned, executed: done, note: "" }),
    });
    setSaving(false);
    setMsg("logged");
    onDone();
  }

  async function rep(track: string) {
    await fetch("/api/write", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rep", track, count: 1 }),
    });
    setMsg(`+1 ${track}`);
    onDone();
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-[11px] text-white/40">
          planned
          <input
            type="number"
            min={0}
            value={planned}
            onChange={(e) => setPlanned(Number(e.target.value))}
            className="field mt-1 w-20 py-1.5"
          />
        </label>
        <label className="text-[11px] text-white/40">
          executed
          <input
            type="number"
            min={0}
            value={done}
            onChange={(e) => setDone(Number(e.target.value))}
            className="field mt-1 w-20 py-1.5"
          />
        </label>
        <button onClick={save} className="btn-gold py-2" disabled={saving}>
          Save day
        </button>
        <div className="flex flex-wrap gap-2">
          {["design", "pitch", "code", "content", "exposure"].map((t) => (
            <button
              key={t}
              onClick={() => rep(t)}
              className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/60 transition hover:border-gold/40 hover:text-gold"
            >
              +{t}
            </button>
          ))}
        </div>
      </div>
      {msg ? <div className="mt-2 text-[11px] text-gold-soft">{msg}</div> : null}
    </div>
  );
}

const GOAL_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmtGoalDeadline(d: string | null): string {
  if (!d) return "no deadline";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return d;
  return `due ${Number(m[3])} ${GOAL_MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

function DirectionPanel() {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [err, setErr] = useState("");

  async function load() {
    setErr("");
    try {
      const res = await fetch("/api/goals", { cache: "no-store" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof d.error === "string" ? d.error : `failed to load goals (${res.status})`);
      }
      setGoals(Array.isArray(d.goals) ? (d.goals as Goal[]) : []);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const activeAnnual = (goals ?? []).filter((g) => g.horizon === "annual" && g.status === "active");

  return (
    <div className="panel p-4">
      <div className="mb-2.5 flex items-center justify-between">
        <div className="kicker">Where am I going?</div>
        <Link href="/goals" className="text-[11px] text-gold/70 hover:text-gold">
          all goals →
        </Link>
      </div>
      {goals === null && !err ? (
        <div className="h-4 w-2/3 animate-pulse rounded bg-white/10" />
      ) : err ? (
        <div className="flex items-center gap-3">
          <span className="text-[12px] text-signal-red/80">{err}</span>
          <button onClick={load} className="btn-ghost !px-2.5 !py-1 text-[11px]">
            retry
          </button>
        </div>
      ) : activeAnnual.length ? (
        <div className="space-y-2.5">
          {activeAnnual.map((g) => (
            <div key={g.id} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-white">{g.title}</div>
                <div className="text-[10.5px] text-white/35">{fmtGoalDeadline(g.deadline)}</div>
              </div>
              <div className="h-1 w-28 shrink-0 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gold transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, g.progress))}%` }}
                />
              </div>
              <span className="w-9 shrink-0 text-right font-mono text-[10px] text-white/40">{g.progress}%</span>
            </div>
          ))}
        </div>
      ) : (
        <Link href="/goals" className="text-[13px] text-white/55 transition hover:text-gold-soft">
          Set your direction — add an annual goal.
        </Link>
      )}
    </div>
  );
}
