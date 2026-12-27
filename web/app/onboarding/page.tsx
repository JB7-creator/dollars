"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";

type Form = {
  name: string; age: string; place: string; identity: string; story: string;
  skills_now: string; skills_target: string; why_goal: string; goal_12m: string;
  fear: string; hours: string; rolemodels: string; one_problem: string;
  exam_date: string; exam_subjects: string;
};

const BLANK: Form = {
  name: "", age: "", place: "", identity: "", story: "", skills_now: "", skills_target: "",
  why_goal: "", goal_12m: "", fear: "", hours: "", rolemodels: "", one_problem: "",
  exam_date: "", exam_subjects: "",
};

const STEPS: { title: string; sub: string; fields: { key: keyof Form; label: string; hint: string; area?: boolean }[] }[] = [
  {
    title: "Who are you?",
    sub: "The board addresses you by name and reasons from this. Be exact.",
    fields: [
      { key: "name", label: "Name", hint: "What should they call you?" },
      { key: "age", label: "Age", hint: "" },
      { key: "place", label: "Where you are right now", hint: "City, country, situation. Dry place? Small town? No ecosystem?" },
      { key: "identity", label: "The identity you are building", hint: "Finish: 'I am someone who ___'" },
      { key: "story", label: "Your story, straight", hint: "What happened. What is your way out." },
    ],
  },
  {
    title: "Skills and the gap",
    sub: "Honest baseline. The board prices the gap, not your feelings.",
    fields: [
      { key: "skills_now", label: "What you can actually do today", hint: "List the skills you could be paid for now. Be brutal." },
      { key: "skills_target", label: "What you are building", hint: "Design, marketing, sales, AI engineering..." },
      { key: "hours", label: "Hours per week you truly have for reps", hint: "Excluding lectures and sleep." },
      { key: "rolemodels", label: "Whose methods you are running", hint: "Hormozi, Leila Hormozi, Codie Sanchez, Buffett, Karpathy" },
    ],
  },
  {
    title: "Why, and what you fear",
    sub: "This is what MIRROR uses when your numbers drift. It does not insult you.",
    fields: [
      { key: "why_goal", label: "Why this matters — the real reason", hint: "Not the resume version. The 3am reason." },
      { key: "goal_12m", label: "What must be true in 12 months", hint: "One sentence with a number in it." },
      { key: "one_problem", label: "The ONE problem you are working right now", hint: "Not five problems. One." },
      { key: "fear", label: "What you are afraid of", hint: "Being called fake? People laughing at beginner work?" },
    ],
  },
  {
    title: "Exams",
    sub: "The board will not let your skills work quietly starve your exam term.",
    fields: [
      { key: "exam_date", label: "When do exams start? (YYYY-MM-DD)", hint: "Leave blank if none this month." },
      { key: "exam_subjects", label: "Subjects and dates", hint: "e.g. Algorithms: 24 Nov; DB: 27 Nov; OS: 2 Dec" },
    ],
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(BLANK);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const cur = STEPS[step];
  const progress = Math.round((step / STEPS.length) * 100);
  const requiredMissing = cur.fields.filter(
    (f) => f.key === "name" || f.key === "one_problem" || f.key === "goal_12m",
  );
  const blocked = requiredMissing.some((f) => !form[f.key].trim());

  function set(key: keyof Form, v: string) {
    setForm((f) => ({ ...f, [key]: v }));
  }

  async function save() {
    setSaving(true);
    setErr("");
    try {
      const payload: Record<string, string | boolean> = {
        ...form,
        exam_note: form.exam_date || form.exam_subjects
          ? `exams start ${form.exam_date || "unknown"}: ${form.exam_subjects}`.trim()
          : "",
        onboarded: true, // the gate flag is now REAL (was silently dropped: defect D16)
      };
      delete payload.exam_date;
      delete payload.exam_subjects;
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `profile save failed (${res.status})`);
      // Side writes are checked; a failure is reported, not swallowed.
      const sideWrites: Promise<Response>[] = [
        fetch("/api/write", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "memory", kind: "identity", text: `${form.name}: ${form.identity || form.story}`.slice(0, 300) }),
        }),
      ];
      if (form.exam_date && form.exam_subjects) {
        for (const line of form.exam_subjects.split(/[;\n]/).map((s) => s.trim()).filter(Boolean)) {
          const m = line.match(/^([^:]+):\s*(\d{4}-\d{2}-\d{2})/);
          sideWrites.push(fetch("/api/write", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "exam",
              subject: (m ? m[1] : line).slice(0, 60),
              exam_date: m ? m[2] : form.exam_date,
              confidence: 1,
              weight: 3,
            }),
          }));
        }
      }
      const results = await Promise.all(sideWrites);
      const failed = results.filter((r) => !r.ok);
      if (failed.length) {
        throw new Error(`Profile saved, but ${failed.length} follow-up write(s) failed. Check the profile page.`);
      }
      router.push("/");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-ink px-5 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-3">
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

        <div className="mb-7">
          <div className="flex justify-between text-[10px] uppercase tracking-[.18em] text-gold/70">
            <span>Step {step + 1} of {STEPS.length}</span>
            <span>{progress}%</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <h1 className="headline text-2xl">{cur.title}</h1>
        <p className="mt-1 text-sm text-white/45">{cur.sub}</p>

        <div className="mt-6 space-y-4">
          {cur.fields.map((f) => (
            <label key={f.key} className="block">
              <div className="kicker mb-1.5">{f.label}</div>
              {f.area ? (
                <textarea
                  value={form[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  rows={3}
                  className="field resize-y leading-relaxed"
                  placeholder={f.hint}
                />
              ) : (
                <input
                  value={form[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  className="field"
                  placeholder={f.hint}
                />
              )}
              {f.hint ? <div className="mt-1 text-[11px] text-white/25">{f.hint}</div> : null}
            </label>
          ))}
        </div>

        {blocked && step === STEPS.length - 1 ? (
          <div className="mt-6 rounded-xl border border-signal-red/40 bg-signal-red/10 p-4 text-[13px] text-signal-red">
            Name, the 12-month goal and the one problem are required. The board cannot be useful
            without them.
          </div>
        ) : null}
        {err ? (
          <div className="mt-6 rounded-xl border border-signal-red/40 bg-signal-red/10 p-4 text-[13px] text-signal-red">
            {err}
          </div>
        ) : null}

        <div className="mt-8 flex items-center justify-between">
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="btn-ghost"
            disabled={step === 0}
          >
            Back
          </button>
          {step < STEPS.length - 1 ? (
            <button onClick={() => setStep((s) => s + 1)} className="btn-gold" disabled={blocked}>
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button onClick={save} className="btn-gold" disabled={saving || blocked}>
              {saving ? "Saving…" : "Enter the board room"} <Check className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="mt-8 text-[11px] leading-relaxed text-white/25">
          Everything here is stored against your signed-in account only, enforced by Row Level
          Security on the database. It is the memory every advisor reads before they answer.
        </p>
      </div>
    </main>
  );
}
