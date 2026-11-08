"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * The gate. No profile = no board. The advisors literally cannot be useful
 * without knowing who he is, so the app refuses to guess.
 */
export function OnboardingGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "granted" | "blocked">("checking");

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
      {children}
    </div>
  );
}
