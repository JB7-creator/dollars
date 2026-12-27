"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, RefreshCw, MessagesSquare } from "lucide-react";
import type { BossState } from "@/lib/types";
import { TopBar } from "@/components/rail";
import { AvatarUploader } from "@/components/avatar";

const FIELDS: { key: keyof Profile; label: string; area?: boolean }[] = [
  { key: "name", label: "Name" },
  { key: "age", label: "Age" },
  { key: "place", label: "Where you are" },
  { key: "identity", label: 'The identity you are building ("I am someone who ___")', area: true },
  { key: "story", label: "Your story", area: true },
  { key: "skills_now", label: "What you can do today", area: true },
  { key: "skills_target", label: "What you are building", area: true },
  { key: "hours", label: "Hours per week for reps" },
  { key: "rolemodels", label: "Whose methods you run" },
  { key: "why_goal", label: "Why this matters", area: true },
  { key: "goal_12m", label: "What must be true in 12 months", area: true },
  { key: "one_problem", label: "The ONE problem right now", area: true },
  { key: "fear", label: "What you fear" },
  { key: "exam_note", label: "Exam situation", area: true },
  { key: "tone", label: "Tone (brutal | warm | analytical)" },
  { key: "master_profile", label: "Master profile (your full foundational profile — the board reads this, condensed, on every answer)", area: true },
];

type Profile = Record<string, string>;

export default function ProfilePage() {
  const router = useRouter();
  const [state, setState] = useState<BossState | null>(null);
  const [form, setForm] = useState<Profile>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [avatar, setAvatar] = useState("");

  async function load() {
    const res = await fetch("/api/profile", { cache: "no-store" });
    const d = await res.json();
    setState(d.state ?? null);
    const p = d.profile ?? {};
    setAvatar(p.avatar_url ?? "");
    setForm(Object.fromEntries(FIELDS.map((f) => [f.key, p[f.key] ?? ""])));
  }

  useEffect(() => {
    load();
  }, []);

  async function save() {
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, onboarded: "true" }),
    });
    const data = await res.json();
    setMsg(data.error ? `failed: ${data.error}` : "saved — every advisor now reads this");
    setSaving(false);
    load();
  }

  return (
    <>
      <TopBar
        kicker="Profile"
        title="Who the board thinks you are"
        right={
          <div className="flex gap-2">
            <button onClick={load} className="btn-ghost">
              <RefreshCw className="h-4 w-4" />
            </button>
            <button onClick={save} className="btn-gold" disabled={saving}>
              <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save"}
            </button>
          </div>
        }
      />
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        <div className="panel p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="kicker mb-1">Update any time</div>
              <p className="max-w-2xl text-[13px] leading-relaxed text-white/55">
                Every advisor reads this before every answer. Change your name, your goal, your
                fear or your exam dates and the next reply changes with it. Nothing is hidden
                behind a &quot;profile complete&quot; screen you can never return to.
              </p>
            </div>
            <button
              onClick={() => router.push("/onboarding")}
              className="btn-ghost shrink-0 !px-3 !py-1.5 !text-[12px]"
            >
              <MessagesSquare className="h-3.5 w-3.5" /> Update via conversation
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="panel p-5 md:col-span-2">
            <AvatarUploader
              currentUrl={avatar}
              name={state?.profile?.name || form.name}
              onSaved={(url) => {
                setAvatar(url);
                setMsg("picture updated — the board sees it everywhere now");
                load();
              }}
            />
          </div>
          {FIELDS.map((f) => (
            <label key={f.key} className="block">
              <div className="kicker mb-1.5">{f.label}</div>
              {f.area ? (
                <textarea
                  value={form[f.key] ?? ""}
                  onChange={(e) => setForm((x) => ({ ...x, [f.key]: e.target.value }))}
                  rows={3}
                  className="field resize-y leading-relaxed"
                />
              ) : (
                <input
                  value={form[f.key] ?? ""}
                  onChange={(e) => setForm((x) => ({ ...x, [f.key]: e.target.value }))}
                  className="field"
                />
              )}
            </label>
          ))}
        </div>

        {msg ? (
          <div className="rounded-xl border border-gold/30 bg-gold/10 p-4 text-[13px] text-gold-soft">
            {msg}
          </div>
        ) : null}

        {state ? (
          <div className="panel p-5">
            <div className="kicker mb-3">Live numbers the board currently sees</div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-[13px]">
              <Stat label="Week execution" value={`${state.kpi.week_execution_pct}%`} />
              <Stat label="Streak" value={`${state.kpi.streak} days`} />
              <Stat label="Reps this week" value={state.kpi.reps_total} />
              <Stat label="Study (14d)" value={`${Math.round((state.study ?? []).reduce((s, x) => s + x.minutes, 0) / 60)}h`} />
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-white/8 bg-white/[.03] px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-wider text-white/30">{label}</div>
      <div className="mt-0.5 font-display text-lg font-semibold text-white">{value}</div>
    </div>
  );
}
