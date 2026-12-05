"use client";

import Link from "next/link";
import { ExternalLink, Flame, MessageSquarePlus, Trophy, Wrench } from "lucide-react";
import { TopBar } from "@/components/rail";
import { SKILL_TRACKS } from "@/lib/skills-data";

export default function SkillsPage() {
  return (
    <>
      <TopBar
        kicker="Post-Exam 1% Roadmap"
        title="Skills, Role Models & Verified Sources"
        right={
          <Link href="/chat" className="btn-gold inline-flex">
            <MessageSquarePlus className="h-3.5 w-3.5" /> Ask a Skill Question
          </Link>
        }
      />
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        <div className="rounded-2xl border border-gold/25 bg-gradient-to-r from-gold/[.08] via-deepblue/[.08] to-transparent p-5">
          <div className="kicker">Why This Stack Wins</div>
          <p className="mt-1 text-sm leading-relaxed text-white/80">
            99% of people learn one commodity skill and beg harsh employers. You stack{" "}
            <span className="font-semibold text-gold">Python Automation + CapCut Video Editing + Content Creation</span>{" "}
            while using <span className="font-semibold text-white">Kenya-safe AI Training & Vector One</span> as your immediate cashflow bridge.
            Every link below has a mandatory proof outcome — never watch without shipping.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {SKILL_TRACKS.map((track) => (
            <div key={track.id} className="panel flex flex-col justify-between border border-white/10 p-5">
              <div className="space-y-4">
                <div className="border-b border-white/[.08] pb-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-semibold text-white">{track.name}</h2>
                    <span className="chip text-[10px]">1% Track</span>
                  </div>
                  <p className="mt-0.5 text-xs text-white/55">{track.tagline}</p>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-black/35 px-2.5 py-1 text-[11px] text-deepblue-soft">
                    <Wrench className="h-3 w-3" /> {track.software}
                  </div>
                </div>

                <div>
                  <div className="kicker mb-1.5">Role Models</div>
                  <ul className="space-y-1.5 text-xs text-white/75">
                    {track.roleModels.map((rm) => (
                      <li key={rm.name}>
                        <span className="font-semibold text-gold">{rm.name}:</span> {rm.why}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="kicker mb-1.5">What You Must Know & Understand (80/20)</div>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-white/75">
                    {track.mustKnow.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-signal-green/25 bg-signal-green/[.06] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-signal-green">
                    <Trophy className="h-3.5 w-3.5" /> What You Will Gain
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/80">{track.whatYouGain}</p>
                  <p className="mt-1 text-[11px] text-gold">Unfair Edge: {track.unfairEdge}</p>
                </div>

                <div>
                  <div className="kicker mb-2">Verified Sources & Mandatory Outcomes</div>
                  <div className="space-y-2">
                    {track.resources.map((res) => (
                      <a
                        key={res.url}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-xl border border-white/10 bg-black/30 p-3 transition hover:border-gold/40"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-gold">
                          <span>{res.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-white/65">
                          <span className="font-semibold text-white/85">Outcome:</span> {res.outcome}
                        </p>
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-white/[.08] pt-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-deepblue-soft">
                  <Flame className="h-3.5 w-3.5 text-gold" /> Sample Daily Drill
                </div>
                <p className="mt-1 text-xs text-white/75">{track.dailyDrills[0]}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
