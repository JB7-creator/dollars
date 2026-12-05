"use client";

import { useState } from "react";
import Link from "next/link";
import { Zap, Sparkles, Compass, ShieldAlert, ArrowRight, Eye, Mic, Flame, Swords } from "lucide-react";

type Scenario = "room" | "pitch" | "fear" | "shovel";

const SCENARIOS: Record<Scenario, { title: string; kicker: string; body: string; quote: string }> = {
  shovel: {
    kicker: "The 1% Contrarian Rule",
    title: "The Shovel Seller vs The 99% Gold Rush",
    body: "In 1849, 300,000 men rushed into rivers to dig for gold. Over 95% left broke, sick, and frustrated. One smart boy didn't dig—he bought every shovel and tool in the area and sold them to the miners. He became a multi-millionaire without gambling. When everyone chases a trend, don't join the crowd. Sell them the tools, the data, or the services they all must use.",
    quote: "Own the tollbooth, don't gamble with the crowd.",
  },
  fear: {
    kicker: "Brain Science Reality",
    title: "Fear Does Not Exist in Present Action",
    body: "Brain scans prove that fear is only an imaginary warning signal created before you act. The physical world contains no fear—only your hesitation. Within 90 seconds of taking real physical action (writing the code, sending the message, solving the problem), your fear centers shut off and your focus engine takes over.",
    quote: "Action creates courage. Never wait to feel ready.",
  },
  room: {
    kicker: "Future Self Social Posture",
    title: "How to Enter Any Room with High Status",
    body: "Walk in unhurried. Do not scan the room nervously looking for approval. Keep quiet: listen 70% of the time, speak 30%. Never brag or over-explain yourself. Ask questions that reveal mechanics: 'What is the hardest part of your operation right now?' Speak with calm confidence and end sentences without rising pitch.",
    quote: "Low status talks to prove worth. High status listens and observes.",
  },
  pitch: {
    kicker: "Pitch Mastery Protocol",
    title: "The 2-Sentence Idea Compression",
    body: "Average people give 10-minute confusing explanations. The top 1% explain anything in 2 clear sentences: 1) The exact problem the other person hates. 2) The simple, unfair mechanism that fixes it. No buzzwords, no complicated jargon. State your price with zero apologies.",
    quote: "If you cannot explain it simply, you don't understand it yet.",
  },
};

export function SpeedEngine() {
  const [goal, setGoal] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeScenario, setActiveScenario] = useState<Scenario>("shovel");

  async function getSpeedPath(e: React.FormEvent) {
    e.preventDefault();
    if (!goal.trim() || loading) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona: "strategist",
          message: `Give me the SHORTEST SPEED TO OUTCOME for this: "${goal}". Cut out 80% of textbook fluff. Use simple, everyday English. Give me 3 direct action steps I can take today.`,
        }),
      });
      const data = await res.json();
      if (data.answer) {
        setResult(data.answer);
      } else {
        setResult("Error calculating path. Please try again.");
      }
    } catch {
      setResult("Bridge connection failed. Check API key in settings.");
    } finally {
      setLoading(false);
    }
  }

  const s = SCENARIOS[activeScenario];

  return (
    <div className="space-y-4">
      {/* speed to outcome engine banner */}
      <div className="panel relative overflow-hidden border border-deepblue/40 bg-gradient-to-r from-ink-panel via-deepblue/[.08] to-gold/[.05] p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[.08] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-deepblue/25 text-deepblue-soft">
              <Zap className="h-4 w-4" />
            </span>
            <div>
              <span className="kicker !text-deepblue-soft">Speed-to-Outcome Engine</span>
              <h3 className="font-display text-base font-semibold text-white">
                Shortest Speed to Any Goal
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/chat?mode=war-room"
              className="btn-ghost inline-flex !py-1 !text-xs hover:!border-deepblue/50"
            >
              <Swords className="h-3.5 w-3.5 text-deepblue-soft" /> Scenario War Room
            </Link>
            <span className="chip-deepblue">Steve Jobs & 1% Velocity</span>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-white/70">
          Describe what you want to achieve or learn. The engine cuts out 80% of textbook fluff and gives you the fastest 3-step execution path today in plain, simple English.
        </p>

        <form onSubmit={getSpeedPath} className="mt-3 flex gap-2">
          <input
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g. Master Database Normalization, Get 1 paid client, Pitch my app idea..."
            className="field flex-1 !border-deepblue/30 !bg-black/40 text-sm focus:!border-deepblue focus:!ring-deepblue/30"
          />
          <button
            type="submit"
            disabled={loading || !goal.trim()}
            className="btn-deepblue shrink-0 !py-2 shadow-glowBlue"
          >
            {loading ? (
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 animate-spin" /> Thinking...
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                Shortest Path <ArrowRight className="h-4 w-4" />
              </span>
            )}
          </button>
        </form>

        {result && (
          <div className="mt-4 animate-fade-up rounded-xl border border-deepblue/40 bg-black/70 p-4 shadow-glowBlue">
            <div className="flex items-center justify-between pb-2">
              <div className="kicker !text-deepblue-soft">Your Compressed 1% Path</div>
              <button
                onClick={() => setResult(null)}
                className="text-[11px] text-white/40 hover:text-white"
              >
                Clear
              </button>
            </div>
            <div className="prose-boss whitespace-pre-wrap text-xs leading-relaxed text-white/90">
              {result}
            </div>
          </div>
        )}
      </div>

      {/* 1% mindsets & scenario playbooks */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* scenario picker */}
        <div className="panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="kicker !text-gold">1% Scenario Playbooks</div>
            <span className="text-[10px] text-white/35">click to switch</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setActiveScenario("shovel")}
              className={`rounded-xl border p-2.5 text-left transition ${
                activeScenario === "shovel"
                  ? "border-gold/60 bg-gold/15 text-white"
                  : "border-white/10 bg-white/[.02] text-white/60 hover:border-gold/30 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Compass className="h-3.5 w-3.5 text-gold" /> Shovel Seller
              </div>
              <div className="mt-1 text-[10px] text-white/45">How to win without gambling</div>
            </button>

            <button
              onClick={() => setActiveScenario("fear")}
              className={`rounded-xl border p-2.5 text-left transition ${
                activeScenario === "fear"
                  ? "border-deepblue/80 bg-deepblue/25 text-white shadow-glowBlue"
                  : "border-white/10 bg-white/[.02] text-white/60 hover:border-deepblue/40 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <ShieldAlert className="h-3.5 w-3.5 text-deepblue-soft" /> Fear Illusion
              </div>
              <div className="mt-1 text-[10px] text-white/45">Brain science of action</div>
            </button>

            <button
              onClick={() => setActiveScenario("room")}
              className={`rounded-xl border p-2.5 text-left transition ${
                activeScenario === "room"
                  ? "border-deepblue/80 bg-deepblue/25 text-white shadow-glowBlue"
                  : "border-white/10 bg-white/[.02] text-white/60 hover:border-deepblue/40 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Eye className="h-3.5 w-3.5 text-deepblue-soft" /> Social Posture
              </div>
              <div className="mt-1 text-[10px] text-white/45">How to act in any room</div>
            </button>

            <button
              onClick={() => setActiveScenario("pitch")}
              className={`rounded-xl border p-2.5 text-left transition ${
                activeScenario === "pitch"
                  ? "border-gold/60 bg-gold/15 text-white"
                  : "border-white/10 bg-white/[.02] text-white/60 hover:border-gold/30 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Mic className="h-3.5 w-3.5 text-gold" /> Pitch Mastery
              </div>
              <div className="mt-1 text-[10px] text-white/45">2-sentence idea power</div>
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-white/[.08] bg-black/30 p-3.5">
            <div className="kicker !text-gold/90">{s.kicker}</div>
            <div className="mt-1 font-display text-sm font-semibold text-white">{s.title}</div>
            <p className="mt-2 text-xs leading-relaxed text-white/70">{s.body}</p>
            <div className="mt-3 flex items-center gap-1.5 border-t border-white/[.06] pt-2 text-[11px] font-medium text-deepblue-soft">
              <Flame className="h-3.5 w-3.5 text-gold" /> {s.quote}
            </div>
          </div>
        </div>

        {/* hormozi consistency & unyielding law */}
        <div className="panel flex flex-col justify-between p-5 border-white/10 bg-gradient-to-br from-ink-panel via-deepblue/[.04] to-transparent">
          <div>
            <div className="flex items-center justify-between">
              <div className="kicker !text-deepblue-soft">Top 1% Consistency Law</div>
              <span className="chip !border-gold/40 !bg-gold/10">Alex Hormozi</span>
            </div>
            <h3 className="mt-1 font-display text-base font-semibold text-white">
              The Boring Reps Win Everything
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-white/70">
              Average people search for motivation. The top 1% worship doing the boring reps every single day, whether they feel like it or not. You don&apos;t judge your business or your grades until you have done <strong className="text-white">100 primary actions</strong>.
            </p>

            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-start gap-2 rounded-lg border border-white/[.06] bg-white/[.02] p-2.5">
                <span className="font-mono text-gold font-bold">01</span>
                <div>
                  <strong className="text-white">No Desperation:</strong> Desperation drives opportunities away. When you work relentlessly with quiet discipline, the universe rewards your certainty.
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-white/[.06] bg-white/[.02] p-2.5">
                <span className="font-mono text-deepblue-soft font-bold">02</span>
                <div>
                  <strong className="text-white">Speed of Execution:</strong> The moment you get an idea, run the smallest test within 24 hours. Speed of implementation separates leaders from dreamers.
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-white/[.08] pt-3 text-[11px] text-white/40">
            &ldquo;You don&apos;t need more information. You need more unsexy reps.&rdquo;
          </div>
        </div>
      </div>
    </div>
  );
}
