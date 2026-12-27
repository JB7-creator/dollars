"use client";

import { Check, Circle } from "lucide-react";
import type { PipelineStage } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PipelineStrip({
  stages,
  onRun,
}: {
  stages: PipelineStage[];
  onRun?: (key: string) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {stages.map((s) => (
        <button
          key={s.key}
          onClick={() => onRun?.(s.key)}
          className={cn(
            "panel-soft group px-3.5 py-3 text-left transition",
            s.ok ? "border-signal-green/40" : "border-dashed border-white/10",
            onRun && "hover:border-gold/40 hover:bg-gold/[.05]",
          )}
        >
          <div className="flex items-center gap-2">
            {s.ok ? (
              <Check className="h-3.5 w-3.5 text-signal-green" />
            ) : (
              <Circle className="h-3.5 w-3.5 text-white/20" />
            )}
            <span className="font-display text-[13px] font-semibold tracking-wide text-white">
              {s.label}
            </span>
          </div>
          <div className="mt-1.5 truncate text-[11px] text-white/45">{s.note || s.desc}</div>
          {s.at ? (
            <div className="mt-1 font-mono text-[10px] text-white/25">{s.at.replace("T", " ")}</div>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function Brief({
  title, body, empty,
}: { title: string; body: string; empty?: string }) {
  return (
    <div className="panel p-4">
      <div className="kicker mb-2">{title}</div>
      {body ? (
        <div className="prose-boss text-[13px]">
          {body.split("\n").map((line, i) => (
            <p key={i} className="mb-1.5">
              {renderInline(line)}
            </p>
          ))}
        </div>
      ) : (
        <div className="text-sm text-white/40">{empty ?? "Not generated yet — run the pipeline stage."}</div>
      )}
    </div>
  );
}

function renderInline(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**"))
      return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`"))
      return <code key={i}>{p.slice(1, -1)}</code>;
    return <span key={i}>{p}</span>;
  });
}
