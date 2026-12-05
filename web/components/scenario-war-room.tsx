"use client";

import { useState } from "react";
import {
  ShieldAlert,
  Zap,
  Flame,
  Compass,
  Mic,
  Code,
  Users,
  Sparkles,
  ArrowRight,
  Copy,
  Check,
  RotateCcw,
  MessageSquare,
} from "lucide-react";

export type AdvisorSkill = {
  id: string;
  name: string;
  title: string;
  weapon: string;
  icon: typeof Zap;
  color: string;
  badge: string;
  promptDirective: string;
};

export const ADVISOR_SKILLS: AdvisorSkill[] = [
  {
    id: "strategist",
    name: "Steve Jobs",
    title: "Speed & Simplicity",
    weapon: "Cuts 80% fluff, shortest speed to outcome, thinks differently from the crowd",
    icon: Zap,
    color: "border-deepblue/60 text-deepblue-soft bg-deepblue/15",
    badge: "Speed to Outcome",
    promptDirective:
      "Act as Steve Jobs combined with Elon Musk. Analyze this scenario. What are 99% of people doing wrong? Give the SHORTEST SPEED TO OUTCOME in simple, punchy English with 3 immediate action steps.",
  },
  {
    id: "scaler",
    name: "The Shovel Seller",
    title: "1% Contrarian Arbitrage",
    weapon: "Don't dig for gold with the broke crowd. Find what tool/service everyone must buy",
    icon: Compass,
    color: "border-gold/60 text-gold-soft bg-gold/15",
    badge: "Shovel Opportunity",
    promptDirective:
      "Act as the Shovel Seller & Codie Sanchez. Analyze this scenario. Where is the crowd rushing to dig gold, and what is the 'shovel' or tool/service that Billy can sell to make money without gambling? Explain in simple English with the real cash math.",
  },
  {
    id: "drill",
    name: "Alex Hormozi",
    title: "$100M Volume & Discipline",
    weapon: "The Value Equation, 100 boring unsexy reps, zero-excuse execution, offer design",
    icon: Flame,
    color: "border-gold/60 text-gold bg-gold/10",
    badge: "100 Boring Reps",
    promptDirective:
      "Act as Alex Hormozi (DRILL). Cut the emotion and judge this scenario by volume, unsexy reps, and the Value Equation (Dream Outcome x Perceived Likelihood / Time Delay x Effort). Tell Billy the exact unsexy reps to do today in simple English.",
  },
  {
    id: "mirror",
    name: "Fear Killer & Brutal Truth",
    title: "Neuroscience of Action",
    weapon: "Science proves fear is only in the wait. Action kills fear in 90 seconds. No excuses",
    icon: ShieldAlert,
    color: "border-red-500/60 text-red-400 bg-red-500/15",
    badge: "Fear Deconstruction",
    promptDirective:
      "Act as MIRROR. Deconstruct the fear and excuses in this scenario using brain science. Prove why fear does not exist in the present moment, call out the price of hesitating, and give the 1 physical action that kills fear in 90 seconds.",
  },
  {
    id: "cultivator",
    name: "Future-Self & Master Pitcher",
    title: "High-Status Presence",
    weapon: "70% listening / 30% speaking, walk unhurried, 2-sentence punchy pitch formula",
    icon: Mic,
    color: "border-deepblue/60 text-deepblue-soft bg-deepblue/15",
    badge: "Room & Pitch Posture",
    promptDirective:
      "Act as CULTIVATOR (Future-Self Coach). For this exact scenario, tell Billy: 1) His exact physical posture, silence rule (70/30), and demeanor. 2) The exact 2-sentence pitch or script to say word-for-word. Speak in simple, everyday English.",
  },
  {
    id: "engineer",
    name: "Andrej Karpathy",
    title: "Fundamentals & Proof",
    weapon: "Build from scratch, type the code, solve past papers unaided, proof over talk",
    icon: Code,
    color: "border-emerald-500/60 text-emerald-400 bg-emerald-500/15",
    badge: "Artifact Proof",
    promptDirective:
      "Act as Andrej Karpathy (ENGINEER). Analyze this scenario through first principles and hard proof. What is the fundamental mechanism? What is the project or past-paper artifact that proves competency? Simple, direct English.",
  },
  {
    id: "board",
    name: "The Full Council",
    title: "Multi-Angle 1% Attack",
    weapon: "The entire Board of Directors analyzes the scenario together for complete mastery",
    icon: Users,
    color: "border-gold/80 text-white bg-gradient-to-r from-gold/20 via-deepblue/20 to-transparent",
    badge: "Full Board Review",
    promptDirective:
      "Act as the entire Board of Directors. Review this scenario through all lenses: Steve Jobs' speed, the Shovel Seller's arbitrage, Hormozi's volume, Fear deconstruction, and Future-Self posture. Deliver ONE unified decision and 3 next steps in simple English.",
  },
];

const PRESETS = [
  {
    label: "Entering a room / Meetup with older business people",
    advisor: "cultivator",
    text: "I am going to a meeting/gathering where older, more experienced business owners and founders are present. I feel slightly intimidated. How should I enter the room, carry myself, socialize, and talk so I am respected and not seen as desperate?",
  },
  {
    label: "Client asks for a big discount",
    advisor: "drill",
    text: "A prospective client wants to hire me for a design/software project but says my price is too expensive and is asking for a 50% discount. How do I handle this negotiation without being desperate or losing them?",
  },
  {
    label: "Scared of failing upcoming exam & procrastinating",
    advisor: "mirror",
    text: "I have university exams in less than a week. I missed classes and feel anxiety and fear when looking at the syllabus, which is causing me to procrastinate on social media. Deconstruct my fear and give me my exact study attack plan today.",
  },
  {
    label: "Finding the 'Shovel' for my next business / side-hustle",
    advisor: "scaler",
    text: "Everyone in my area is chasing either generic freelancing or copying the same saturated ideas. I want to build a business that sells the 'shovels and tools' to people already spending money. How do I spot the tollbooth in my market?",
  },
  {
    label: "I have a complex idea and need a 2-sentence pitch",
    advisor: "strategist",
    text: "I have built a web application / software project, but when people ask me what it does, I ramble on for 5 minutes and they look bored. How do I compress this into a high-status 2-sentence pitch that grabs attention immediately?",
  },
];

export function ScenarioWarRoom({ onDiscussInChat }: { onDiscussInChat?: (advisorId: string, initialMsg: string) => void }) {
  const [scenario, setScenario] = useState("");
  const [selectedAdvisor, setSelectedAdvisor] = useState<string>("strategist");
  const [loading, setLoading] = useState(false);
  const [solution, setSolution] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const advisor = ADVISOR_SKILLS.find((a) => a.id === selectedAdvisor) ?? ADVISOR_SKILLS[0];

  async function solveScenario(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!scenario.trim() || loading) return;

    setLoading(true);
    setSolution(null);

    const directive = advisor.promptDirective;
    const finalMessage = `[SCENARIO WAR ROOM SOLVER]
DIRECTIVE FOR ${advisor.name.toUpperCase()}:
${directive}

USER'S REAL-LIFE SCENARIO:
"${scenario.trim()}"

FORMAT YOUR RESPONSE IN SIMPLE, PLAIN, PUNCHY ENGLISH:
1. THE 1% TRUTH: What the 99% average crowd does wrong in this scenario vs what the elite 1% do.
2. YOUR EXACT SCRIPT / BEHAVIOR: Word-for-word what to say or exact physical actions/posture.
3. TODAY'S 3-STEP SPEED EXECUTION: Step 1, Step 2, Step 3.`;

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona: advisor.id === "board" ? "board" : advisor.id,
          message: finalMessage,
        }),
      });
      const data = await res.json();
      if (data.answer) {
        setSolution(data.answer);
      } else {
        setSolution("Failed to generate plan. Please verify server connection.");
      }
    } catch {
      setSolution("Bridge connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function applyPreset(p: typeof PRESETS[0]) {
    setScenario(p.text);
    setSelectedAdvisor(p.advisor);
    setSolution(null);
  }

  function copyPlan() {
    if (!solution) return;
    navigator.clipboard.writeText(solution);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function launchChat() {
    if (!onDiscussInChat || !solution) return;
    onDiscussInChat(advisor.id, `Following up on our scenario: "${scenario.slice(0, 100)}..."`);
  }

  return (
    <div className="space-y-6">
      {/* top banner */}
      <div className="panel relative overflow-hidden border border-deepblue/40 bg-gradient-to-br from-ink-panel via-deepblue/[.08] to-gold/[.05] p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.08] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-deepblue/25 text-deepblue-soft">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <span className="kicker !text-deepblue-soft">The Boardroom Scenario War Room</span>
                <h2 className="font-display text-lg font-bold text-white">
                  Describe Any Scenario — Deploy Any Mentor’s Skills
                </h2>
              </div>
            </div>
            <p className="mt-1 text-xs text-white/50">
              Input any real situation you are facing. Choose whose specialized brain you want to solve it. Get the 1% tactical move in simple English.
            </p>
          </div>
          <span className="chip-deepblue">MVP Interactive Solver</span>
        </div>

        {/* quick presets */}
        <div className="mt-4">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-white/40 mb-2">
            Instant Real-World Scenarios (Click to test):
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => applyPreset(p)}
                className="rounded-lg border border-white/10 bg-white/[.02] px-3 py-1.5 text-left text-xs text-white/70 transition hover:border-deepblue/60 hover:bg-deepblue/10 hover:text-white"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* step 1: scenario input */}
        <form onSubmit={solveScenario} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-1.5">
              1. Describe Your Scenario in Detail:
            </label>
            <textarea
              rows={3}
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              placeholder="e.g. When I go to this event tomorrow, everyone is wealthy and talking about high-level topics. How should I act, what should I say, and how do I avoid looking inexperienced?"
              className="field !border-deepblue/30 !bg-black/50 text-sm leading-relaxed focus:!border-deepblue focus:!ring-deepblue/30"
            />
          </div>

          {/* step 2: advisor selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-white/70 mb-2">
              2. Select Which Advisor Deploys Their Skills:
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {ADVISOR_SKILLS.map((adv) => {
                const Icon = adv.icon;
                const active = selectedAdvisor === adv.id;
                return (
                  <button
                    key={adv.id}
                    type="button"
                    onClick={() => setSelectedAdvisor(adv.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-deepblue bg-deepblue/20 ring-1 ring-deepblue/50 text-white shadow-glowBlue"
                        : "border-white/10 bg-white/[.02] text-white/60 hover:border-deepblue/40 hover:bg-white/[.04] hover:text-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`p-1.5 rounded-lg border ${adv.color}`}>
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="font-display text-xs font-bold text-white">{adv.name}</div>
                      </div>
                      <span className="text-[9px] uppercase tracking-wider text-gold-soft/80">{adv.badge}</span>
                    </div>
                    <div className="mt-2 text-[11px] leading-snug text-white/50">{adv.weapon}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* submit button */}
          <div className="flex items-center justify-between pt-2">
            <div className="text-[11px] text-white/40">
              Selected: <strong className="text-deepblue-soft">{advisor.name}</strong> ({advisor.title})
            </div>
            <button
              type="submit"
              disabled={loading || !scenario.trim()}
              className="btn-deepblue flex items-center gap-2 px-6 py-2.5 shadow-glowBlue"
            >
              {loading ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin" /> Solving Scenario...
                </>
              ) : (
                <>
                  Solve with {advisor.name} <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* step 3: the solution view */}
        {solution && (
          <div className="mt-6 animate-fade-up rounded-2xl border border-deepblue/50 bg-black/75 p-6 shadow-glowBlue">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.08] pb-3">
              <div className="flex items-center gap-2">
                <span className="chip-deepblue !py-1 !text-xs font-bold">
                  {advisor.name}’s 1% Battle Plan
                </span>
                <span className="text-xs text-white/40">• Plain English Execution</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyPlan}
                  className="btn-ghost !px-3 !py-1.5 !text-xs"
                >
                  {copied ? (
                    <span className="flex items-center gap-1 text-emerald-400">
                      <Check className="h-3.5 w-3.5" /> Copied
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <Copy className="h-3.5 w-3.5" /> Copy Plan
                    </span>
                  )}
                </button>
                {onDiscussInChat && (
                  <button
                    type="button"
                    onClick={launchChat}
                    className="btn-gold !px-3 !py-1.5 !text-xs"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Discuss in Chat
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSolution(null)}
                  className="btn-ghost !p-1.5"
                  title="Clear"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="prose-boss mt-4 whitespace-pre-wrap text-sm leading-relaxed text-white/90">
              {solution}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
