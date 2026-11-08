"use client";

import { useState } from "react";
import { ADVISORS } from "@/lib/types";
import { TopBar } from "@/components/rail";
import { cn } from "@/lib/utils";

const DOSSIER: Record<string, { role: string; methods: string[]; lens: string }> = {
  board: {
    role: "Chief of Staff — runs the full Board protocol",
    methods: ["Problem definition", "Opportunity cost", "Margin of safety", "Mastery ladder"],
    lens: "Your judgment, made independent",
  },
  drill: {
    role: "Alex Hormozi + Leila Hormozi — offers, sales, execution, ops",
    methods: ["Value equation", "More value less friction", "MOBS volume", "SOPs + KPI dashboards"],
    lens: "Daily execution and cash",
  },
  scaler: {
    role: "Codie Sanchez — acquisition, cashflow, distribution",
    methods: ["Boring businesses", "Radius of control", "Buy cashflow", "Distribution before product"],
    lens: "Wealth creation, not applause",
  },
  strategist: {
    role: "Elon Musk — first principles decomposition",
    methods: ["Question requirements", "Delete", "Simplify", "Accelerate", "Automate last"],
    lens: "Minimum viable path",
  },
  engineer: {
    role: "Andrej Karpathy + Alexandr Wang + Lauren Tan — technical depth",
    methods: ["Build twice", "Fundamentals first", "Projects over courses", "Data as leverage"],
    lens: "Real capability, provable artifacts",
  },
  mirror: {
    role: "Your future self — the brutal mirror",
    methods: ["Excuse vs data", "Fear math", "Pain as fuel", "Numbers over narrative"],
    lens: "Honest self-assessment",
  },
  cultivator: {
    role: "Environment, people and hope",
    methods: ["Friend audit", "Content diet", "Room as tool", "Evidence it's possible"],
    lens: "Inputs that make the work possible",
  },
};

export default function PeoplePage() {
  const [sel, setSel] = useState("board");
  const d = DOSSIER[sel];
  const advisor = ADVISORS.find((a) => a.id === sel)!;

  return (
    <>
      <TopBar kicker="The board" title="Advisors" />
      <div className="flex min-h-0 min-w-0 flex-1 flex-row">
        <aside className="w-[260px] shrink-0 overflow-y-auto border-r border-white/10 bg-ink/60 p-3">
          <div className="space-y-1">
            {ADVISORS.map((a) => (
              <button
                key={a.id}
                onClick={() => setSel(a.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition",
                  sel === a.id ? "bg-gold/[.12] text-gold" : "text-white/60 hover:bg-white/[.04]",
                )}
              >
                <span className="grid h-7 w-7 place-items-center rounded-full border border-white/10 bg-white/[.04] text-[10px] font-semibold">
                  {a.name.slice(0, 2)}
                </span>
                <span>
                  <span className="block font-display text-[13px] font-semibold">{a.name}</span>
                  <span className="block text-[10px] text-white/35">{a.sub}</span>
                </span>
              </button>
            ))}
          </div>
        </aside>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="panel p-6">
            <div className="kicker">{advisor.sub}</div>
            <h2 className="mt-1 font-display text-2xl font-semibold text-white">{advisor.name}</h2>
            <p className="mt-2 max-w-2xl text-sm text-white/60">{d.role}</p>
            <div className="gold-rule my-5" />
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <div className="kicker mb-2">Methods it runs</div>
                <ul className="space-y-1.5 text-[13px] text-white/70">
                  {d.methods.map((m) => (
                    <li key={m} className="flex gap-2">
                      <span className="text-gold">▸</span> {m}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="kicker mb-2">What it optimises for</div>
                <div className="text-[13px] text-white/70">{d.lens}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
