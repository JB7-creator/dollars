"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import type { BossState, ProjectRow } from "@/lib/types";
import { TopBar } from "@/components/rail";
import { cn } from "@/lib/utils";

const STATUSES = ["active", "paused", "explored", "done", "killed"] as const;

export default function ProjectsPage() {
  const [state, setState] = useState<BossState | null>(null);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [editing, setEditing] = useState<ProjectRow | null>(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const [s, p] = await Promise.all([
      fetch("/api/state", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/projects", { cache: "no-store" }).then((r) => r.json()),
    ]);
    if (!s.error) setState(s as BossState);
    setProjects(p.projects ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  const active = projects.filter((p) => p.status === "active");
  const rest = projects.filter((p) => p.status !== "active");

  return (
    <>
      <TopBar
        kicker={`${active.length} active · ${projects.length} total`}
        title="Projects & evidence"
        right={
          <button onClick={() => setEditing({
            id: "", name: "", url: "", status: "explored", audience: "",
            summary: "", users: 0, evidence: "", next_step: "",
          })} className="btn-gold">
            <Save className="h-4 w-4" /> New project
          </button>
        }
      />
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        <div className="panel p-5">
          <div className="kicker mb-1">Rule the board enforces</div>
          <p className="max-w-3xl text-[13px] leading-relaxed text-white/55">
            A project is evidence, not an intention. If it has no URL, no artifact and no paying
            user, it is <span className="text-gold/80">explored</span>, not active. The moment he
            opens a new project while one is active, the board will ask what the active one is
            missing. He chose {active.length} to run right now.
          </p>
        </div>

        <Section title="Running now" list={active} onEdit={setEditing} onReload={load} setMsg={setMsg} />
        <Section
          title="Everything else (paused, explored, done, killed)"
          list={rest}
          onEdit={setEditing}
          onReload={load}
          setMsg={setMsg}
        />

        {editing ? (
          <EditSheet
            project={editing}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              setMsg("project saved");
              load();
            }}
          />
        ) : null}
        {msg ? (
          <div className="rounded-xl border border-gold/30 bg-gold/10 p-3 text-[13px] text-gold-soft">
            {msg}
          </div>
        ) : null}
        {state ? (
          <div className="panel p-5">
            <div className="kicker mb-2">Why this page exists</div>
            <p className="text-[13px] leading-relaxed text-white/55">
              The board refuses four parallel businesses. One problem, one active project, one paid
              outcome. The rest sit here with a date and a reason, so nothing is "lost" — only
              sequenced.
            </p>
          </div>
        ) : null}
      </div>
    </>
  );
}

function Section({
  title, list, onEdit, onReload, setMsg,
}: {
  title: string;
  list: ProjectRow[];
  onEdit: (p: ProjectRow) => void;
  onReload: () => void;
  setMsg: (s: string) => void;
}) {
  return (
    <div>
      <div className="kicker mb-2">{title}</div>
      <div className="grid gap-3 lg:grid-cols-2">
        {list.map((p) => (
          <button
            key={p.id}
            onClick={() => onEdit(p)}
            className="panel p-4 text-left transition hover:border-gold/30"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="font-display text-[15px] font-semibold text-white">{p.name}</div>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2.5 py-1 text-[10px] uppercase tracking-wider",
                  p.status === "active"
                    ? "bg-signal-green/15 text-signal-green"
                    : p.status === "killed"
                      ? "bg-signal-red/15 text-signal-red"
                      : "bg-white/10 text-white/45",
                )}
              >
                {p.status}
              </span>
            </div>
            {p.url ? (
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="mt-0.5 block truncate font-mono text-[11px] text-gold/70 hover:text-gold"
              >
                {p.url}
              </a>
            ) : null}
            <div className="mt-2 text-[12.5px] leading-relaxed text-white/60">{p.summary}</div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-white/35">
              {p.users ? <span>~{p.users} users</span> : null}
              {p.evidence ? <span>evidence: {p.evidence}</span> : null}
            </div>
            {p.next_step ? (
              <div className="mt-2 border-l-2 border-gold/50 pl-2 text-[12px] text-white/55">
                <span className="text-gold/70">next:</span> {p.next_step}
              </div>
            ) : null}
          </button>
        ))}
        {!list.length ? <div className="text-xs text-white/35">Nothing here.</div> : null}
      </div>
    </div>
  );
}

function EditSheet({
  project, onClose, onSaved,
}: {
  project: ProjectRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [p, setP] = useState<ProjectRow>(project);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function save() {
    setSaving(true);
    setErr("");
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error);
      onSaved();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function kill() {
    await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...p, status: "killed" }),
    });
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/60 p-4 sm:place-items-center">
      <div className="panel w-full max-w-xl p-5">
        <div className="kicker mb-3">{p.id ? "Edit project" : "New project"}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" value={p.name} onChange={(v) => setP({ ...p, name: v })} />
          <Field label="URL" value={p.url} onChange={(v) => setP({ ...p, url: v })} />
          <Field label="Audience" value={p.audience} onChange={(v) => setP({ ...p, audience: v })} />
          <Field label="Users" value={String(p.users)} onChange={(v) => setP({ ...p, users: Number(v) || 0 })} />
          <label className="block sm:col-span-2">
            <div className="kicker mb-1.5">Status</div>
            <select
              value={p.status}
              onChange={(e) => setP({ ...p, status: e.target.value })}
              className="field"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <div className="kicker mb-1.5">What it is</div>
            <textarea
              value={p.summary}
              onChange={(e) => setP({ ...p, summary: e.target.value })}
              rows={3}
              className="field resize-y leading-relaxed"
            />
          </label>
          <label className="block sm:col-span-2">
            <div className="kicker mb-1.5">Evidence shipped (no evidence = explored)</div>
            <textarea
              value={p.evidence}
              onChange={(e) => setP({ ...p, evidence: e.target.value })}
              rows={2}
              className="field resize-y leading-relaxed"
            />
          </label>
          <label className="block sm:col-span-2">
            <div className="kicker mb-1.5">Next measurable step</div>
            <input value={p.next_step} onChange={(e) => setP({ ...p, next_step: e.target.value })} className="field" />
          </label>
        </div>
        {err ? <div className="mt-3 text-[12px] text-signal-red">{err}</div> : null}
        <div className="mt-4 flex items-center justify-between">
          <button onClick={kill} className="btn-ghost !border-signal-red/40 !text-signal-red">
            Kill it
          </button>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost">Cancel</button>
            <button onClick={save} className="btn-gold" disabled={saving}>
              {saving ? "Saving…" : "Save project"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label, value, onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <div className="kicker mb-1.5">{label}</div>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="field" />
    </label>
  );
}
