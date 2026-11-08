"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertOctagon } from "lucide-react";

type Health = {
  backend: "supabase" | "python";
  supabase_configured: boolean;
  missing_supabase_env: string[];
  python_brain_available: boolean;
  llm: string;
  vercel_env: string;
  fix?: string;
};

/**
 * The gate. No profile = no board. The advisors literally cannot be useful
 * without knowing who he is, so the app refuses to guess.
 */
export function OnboardingGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "granted" | "blocked">("checking");
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((h) => alive && setHealth(h))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    fetch("/api/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        const p = d.profile ?? {};
        const ok = p.onboarded === true || p.onboarded === "true";
        setStatus(ok ? "granted" : "blocked");
        if (!ok) router.replace("/onboarding");
      })
      .catch(() => alive && setStatus("blocked"));
    return () => {
      alive = false;
    };
  }, [router]);

  const broken =
    health &&
    health.backend === "python" &&
    !health.python_brain_available;

  if (status === "blocked") {
    return (
      <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto p-10">
        <div className="max-w-md text-center">
          <div className="kicker mb-3">Access locked</div>
          <h2 className="headline text-xl">The board needs to know who you are.</h2>
          <p className="mt-2 text-sm text-white/45">
            No profile, no advisors. Every answer they give is built on who you are, what you fear
            and what you have already done.
          </p>
          <button onClick={() => router.replace("/onboarding")} className="btn-gold mt-5">
            Build my profile
          </button>
          {broken ? <ConfigNotice health={health} /> : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        status === "checking"
          ? "pointer-events-none flex min-h-0 flex-1 flex-col opacity-40"
          : "flex min-h-0 flex-1 flex-col"
      }
    >
      {broken ? <ConfigNotice health={health} /> : null}
      {children}
    </div>
  );
}

function ConfigNotice({ health }: { health: Health }) {
  return (
    <div className="border-b border-signal-red/40 bg-signal-red/10 px-6 py-3.5">
      <div className="flex items-start gap-2.5">
        <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-signal-red" />
        <div className="min-w-0">
          <div className="font-display text-[13px] font-semibold text-signal-red">
            Supabase is not configured on this deployment
          </div>
          <div className="mt-1 text-[12.5px] leading-relaxed text-white/70">
            Missing:{" "}
            <span className="font-mono text-gold-soft">{health.missing_supabase_env.join(", ")}</span>
            . Backend running: <span className="font-mono">{health.backend}</span> · LLM:{" "}
            <span className="font-mono">{health.llm}</span> · environment:{" "}
            <span className="font-mono">{health.vercel_env}</span>. Set the variables in Vercel for{" "}
            <strong>this</strong> environment, then{" "}
            <strong>redeploy — env changes only apply to new deployments.</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

