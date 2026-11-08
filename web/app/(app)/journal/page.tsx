"use client";

import { useEffect, useState } from "react";
import type { BossState } from "@/lib/types";
import { TopBar } from "@/components/rail";

export default function JournalPage() {
  const [state, setState] = useState<BossState | null>(null);
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/state", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => !d.error && setState(d as BossState));
  }, []);

  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ persona: "mirror", message: `Review this journal entry:\n${text}` }),
    });
    const data = await res.json();
    setReply(data.answer ?? data.error ?? "");
    setBusy(false);
  }

  return (
    <>
      <TopBar kicker="Private — local only" title="Journal" />
      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write it straight. No performance."
          className="field min-h-[160px] w-full resize-y leading-relaxed"
        />
        <div className="flex gap-2">
          <button onClick={send} disabled={busy} className="btn-gold">
            {busy ? "MIRROR reading…" : "Send to MIRROR"}
          </button>
        </div>
        {reply ? (
          <div className="panel p-5">
            <div className="kicker mb-2">MIRROR</div>
            <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-white/75">
              {reply}
            </pre>
          </div>
        ) : null}
        {state?.journal?.length ? (
          <div className="panel p-4">
            <div className="kicker mb-3">Recent entries</div>
            <div className="space-y-3">
              {state.journal.map((j, i) => (
                <div key={i} className="text-[13px] text-white/70">
                  <div className="mb-1 font-mono text-[10px] text-white/30">{j.d}</div>
                  {j.text}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
