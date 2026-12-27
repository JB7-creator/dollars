"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, RefreshCw } from "lucide-react";
import {
  OnboardingChat,
  ONBOARDING_LABELS,
  type OnboardingSnapshot,
} from "@/components/onboarding-chat";
import { cn } from "@/lib/utils";

/**
 * Conversational onboarding (brief §2): replace the form wizard with an
 * interview. GET /api/onboarding drives the "Profile completeness" sidebar;
 * every POST turn returns the fresh `missing` list, so the sidebar derives
 * from the latest response without a second request.
 */

const ALL_KEYS = Object.keys(ONBOARDING_LABELS);

export default function OnboardingPage() {
  const [snap, setSnap] = useState<OnboardingSnapshot | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadErr("");
    try {
      const res = await fetch("/api/onboarding", { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as {
        profile?: Record<string, string>;
        missing?: string[];
        onboarded?: boolean;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || `Could not load your profile (${res.status})`);
      setSnap({
        profile: data.profile ?? {},
        missing: Array.isArray(data.missing) ? data.missing : [],
        onboarded: Boolean(data.onboarded),
      });
    } catch (e) {
      setLoadErr((e as Error).message || "Could not load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const missing = snap?.missing ?? [];
  const knownCount = ALL_KEYS.filter((k) => !missing.includes(k)).length;
  const pct = Math.round((knownCount / ALL_KEYS.length) * 100);

  return (
    <main className="min-h-screen bg-ink px-5 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gold font-display text-sm font-bold text-ink">
            D
          </div>
          <div>
            <div className="font-display text-sm font-semibold tracking-wide text-white">DOLAS</div>
            <div className="text-[10px] uppercase tracking-[.16em] text-white/35">
              Build your profile first
            </div>
          </div>
        </div>

        <div className="gold-rule mt-6" />

        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1fr_320px]">
          {loading ? (
            <div className="panel grid h-[65vh] min-h-[460px] place-items-center">
              <div className="text-sm text-white/35">Loading your profile…</div>
            </div>
          ) : loadErr ? (
            <div className="panel grid h-[65vh] min-h-[460px] place-items-center p-6">
              <div className="max-w-sm text-center">
                <div className="rounded-xl border border-signal-red/40 bg-signal-red/10 p-4 text-left text-[13px] leading-relaxed text-signal-red">
                  {loadErr}
                </div>
                <button onClick={load} className="btn-ghost mt-4">
                  <RefreshCw className="h-4 w-4" /> Retry
                </button>
              </div>
            </div>
          ) : (
            <OnboardingChat
              initial={snap}
              onMissing={(m) => setSnap((s) => (s ? { ...s, missing: m } : s))}
            />
          )}

          <aside className="panel p-5">
            <div className="kicker">Profile completeness</div>
            {snap ? (
              <>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-semibold text-white">{pct}%</span>
                  <span className="text-[10px] uppercase tracking-[.16em] text-white/35">
                    profile known
                  </span>
                </div>
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gold transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <ul className="mt-4 space-y-2">
                  {ALL_KEYS.map((k) => {
                    const isMissing = missing.includes(k);
                    return (
                      <li key={k} className="flex items-center gap-2.5 text-[12.5px]">
                        <span
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",
                            isMissing ? "border border-white/25" : "bg-gold",
                          )}
                        />
                        <span className={cn(isMissing ? "text-white/40" : "text-navy-mist")}>
                          {ONBOARDING_LABELS[k]}
                        </span>
                        {!isMissing ? (
                          <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-gold/80" />
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-4 text-[11px] leading-relaxed text-white/25">
                  Gold means the board already knows it. Skip anything — nothing here is
                  compulsory, and you can fill the gaps at any time.
                </p>
              </>
            ) : (
              <div className="mt-3 text-[12.5px] text-white/35">
                {loadErr ? "Unavailable until your profile loads." : "Loading…"}
              </div>
            )}
          </aside>
        </div>

        <p className="mt-8 text-[11px] leading-relaxed text-white/25">
          Everything here is stored against your signed-in account only, enforced by Row Level
          Security on the database. It is the memory every advisor reads before they answer.
        </p>
      </div>
    </main>
  );
}
