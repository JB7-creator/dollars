"use client";

import { Flame, AlertOctagon, ScanEye } from "lucide-react";
import { brutalTruth } from "@/lib/personas";
import type { BossState } from "@/lib/types";

/**
 * The brutal truth panel. Everything here is arithmetic on HIS OWN numbers -
 * no projections, no shame, no invented hours. MIRROR's only allowed inputs.
 */
export function BrutalTruth({ state }: { state: BossState }) {
  const daily = state.daily ?? [];
  const planned = daily.reduce((s, d) => s + d.planned, 0);
  const executed = daily.reduce((s, d) => s + d.executed, 0);
  const weeks = Math.max(daily.length / 7, 0.25);
  const perWeek = Math.round(executed / weeks);
  const repsPerWeek = Math.round(state.kpi.reps_total / weeks);
  const studyHours = +((state.study ?? []).reduce((s, x) => s + x.minutes, 0) / 60 / weeks).toFixed(1);
  const distractions = (state.distractions ?? []).length;
  const artifacts = state.memories.filter((m) => m.kind === "artifact").length;

  const hoursPerWeek = Number(state.profile.hours) || 20;
  const required = Math.max(Math.round((hoursPerWeek * 0.85) / 2), 1);
  const gap = Math.max(required - perWeek, 0);

  const lines = brutalTruth({
    name: state.profile.name || "",
    daysLogged: daily,
    repsTotal: state.kpi.reps_total,
    revenue: state.kpi.revenue_total,
    studyMinutes: (state.study ?? []).reduce((s, x) => s + x.minutes, 0),
    distractions,
    goal12m: state.profile.goal_12m || "",
    hoursPerWeek,
    artifacts,
  }).split("\n");

  const verdict =
    daily.length === 0
      ? "No days logged. The verdict is the absence itself — there is nothing to judge yet, and that is already the answer."
      : gap === 0
        ? "He is running at the required rate. The only question left is whether the rate is pointed at the goal."
        : `He is ${gap} blocks a week short of the gap. Anything else on his mind right now is noise.`;

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 bg-signal-red/[.06] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <AlertOctagon className="h-4 w-4 text-signal-red" />
          <span className="font-display text-[13px] font-semibold tracking-wide text-white">
            COST OF INACTION
          </span>
        </div>
        <span className="text-[10px] uppercase tracking-[.18em] text-white/30">MIRROR</span>
      </div>

      <div className="grid gap-px bg-white/[.06] sm:grid-cols-4">
        <Cell label="Blocks this week" value={`${state.kpi.executed_blocks}/${state.kpi.planned_blocks}`} sub={`${state.kpi.week_execution_pct}% executed`} />
        <Cell label="Required" value={`${required}`} sub={`blocks/week for the goal`} />
        <Cell label="Gap" value={`${gap}`} sub="blocks/week of avoidance" accent={gap > 0} />
        <Cell label="Streak" value={`${state.kpi.streak}d`} sub="consecutive kept days" />
      </div>

      <div className="space-y-1.5 px-5 py-4">
        {lines.map((l, i) => (
          <div key={i} className="font-mono text-[11.5px] leading-relaxed text-white/55">
            {l}
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 bg-black/20 px-5 py-4">
        <div className="kicker mb-1.5">Verdict</div>
        <p className="text-[13.5px] leading-relaxed text-white/80">{verdict}</p>
      </div>

      <div className="border-t border-white/10 px-5 py-3.5 text-[11px] leading-relaxed text-white/35">
        <div className="flex items-center gap-2">
          <ScanEye className="h-3.5 w-3.5 text-gold/60" />
          Only numbers he logged himself. No projections, no invented income, no shame.{" "}
          {distractions ? `${distractions} distraction events counted.` : ""} {artifacts ? `${artifacts} public artifacts recorded.` : "No public artifacts recorded."}
        </div>
      </div>
    </div>
  );
}

function Cell({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className="bg-ink-panel px-5 py-3.5">
      <div className="text-[10px] uppercase tracking-wider text-white/30">{label}</div>
      <div className={accent ? "mt-0.5 font-display text-2xl font-semibold text-signal-red" : "mt-0.5 font-display text-2xl font-semibold text-white"}>
        {value}
      </div>
      <div className="text-[11px] text-white/35">{sub}</div>
    </div>
  );
}

export function RepBar({ byTrack }: { byTrack: Record<string, number> }) {
  const entries = Object.entries(byTrack).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  return (
    <div className="panel p-4">
      <div className="kicker mb-3 flex items-center gap-2">
        <Flame className="h-3.5 w-3.5 text-gold/70" /> Reps this week
      </div>
      {entries.length ? (
        <div className="space-y-2">
          {entries.map(([k, v]) => (
            <div key={k} className="flex items-center gap-3">
              <span className="w-20 shrink-0 text-[12px] text-white/60">{k}</span>
              <div className="h-2 flex-1 rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gold/70" style={{ width: `${(v / max) * 100}%` }} />
              </div>
              <span className="font-mono text-[12px] text-white/50">{v}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-xs text-white/35">No reps logged this week. A rep is a thing done, not planned.</div>
      )}
    </div>
  );
}
