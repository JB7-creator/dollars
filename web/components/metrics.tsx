"use client";

import { cn } from "@/lib/utils";

export function Ring({
  value,
  label,
  note,
  size = 92,
  tone = "gold",
}: {
  value: number;
  label: string;
  note?: string;
  size?: number;
  tone?: "gold" | "blue" | "red";
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const colors =
    tone === "gold"
      ? { from: "#D4AF37", to: "#B8912C" }
      : tone === "blue"
        ? { from: "#4C7BD9", to: "#25406E" }
        : { from: "#E05B52", to: "#B3261E" };
  return (
    <div className="flex items-center gap-3">
      <div
        className="relative grid place-items-center rounded-full"
        style={{
          width: size,
          height: size,
          background: `conic-gradient(${colors.from} ${pct * 3.6}deg, rgba(255,255,255,.07) 0deg)`,
        }}
      >
        <div
          className="grid place-items-center rounded-full bg-ink-panel"
          style={{ width: size - 14, height: size - 14 }}
        >
          <span className="font-display text-xl font-semibold tabular-nums text-white">{pct}%</span>
        </div>
      </div>
      <div>
        <div className="kicker">{label}</div>
        {note ? <div className="mt-0.5 text-xs text-white/55">{note}</div> : null}
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className={cn("panel-soft px-4 py-3.5", accent && "border-gold/30 bg-gold/[.07]")}>
      <div className="kicker">{label}</div>
      <div
        className={cn(
          "mt-1 font-display text-2xl font-semibold tabular-nums",
          accent ? "text-gold" : "text-white",
        )}
      >
        {value}
      </div>
      {sub ? <div className="mt-0.5 text-xs text-white/45">{sub}</div> : null}
    </div>
  );
}

export function Heatmap({ days }: { days: { d: string; pct: number }[] }) {
  const byDay = new Map(days.map((x) => [x.d, x.pct]));
  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);

  // align the grid so the first column is a Monday (Mon..Sun rows, 6 week columns)
  const start = new Date(today);
  start.setDate(start.getDate() - 34);
  while (start.getDay() !== 1) start.setDate(start.getDate() - 1);

  const cells: { d: string; pct: number }[] = [];
  for (let w = 0; w < 6; w++) {
    for (let dow = 0; dow < 7; dow++) {
      const d = new Date(start);
      d.setDate(start.getDate() + w * 7 + dow);
      const key = d.toISOString().slice(0, 10);
      if (key > todayKey) break;
      cells.push({ d: key, pct: byDay.get(key) ?? -1 });
    }
  }

  return (
    <div className="flex gap-2">
      <div className="grid grid-rows-7 gap-[3px] pt-[1px] text-[9px] text-white/30">
        {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
          <span key={i} className="h-[13px] leading-[13px]">
            {x}
          </span>
        ))}
      </div>
      <div className="grid grid-flow-col grid-rows-7 gap-[3px]">
        {cells.map((c) => (
          <div
            key={c.d}
            title={`${c.d}: ${c.pct < 0 ? "no data" : `${Math.round(c.pct)}%`}`}
            className={cn(
              "h-[13px] w-[13px] rounded-[3px] border",
              c.pct < 0 && "border-white/5 bg-white/[.02]",
              c.pct >= 0 && c.pct < 60 && "border-gold/20 bg-gold/10",
              c.pct >= 60 && c.pct < 100 && "border-gold/40 bg-gold/30",
              c.pct >= 100 && "border-gold/60 bg-gold/55",
              c.d === todayKey && "ring-1 ring-gold/80",
            )}
          />
        ))}
      </div>
    </div>
  );
}
