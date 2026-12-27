"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import type { Goal, Horizon } from "@/lib/dolas-store";
import { TopBar } from "@/components/rail";
import { cn } from "@/lib/utils";

const HORIZONS: Horizon[] = ["annual", "quarterly", "monthly", "weekly", "daily"];
const STATUSES: Goal["status"][] = ["active", "done", "paused", "dropped"];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmtDeadline(d: string | null): string {
  if (!d) return "no deadline";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return d;
  return `due ${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

type Draft = {
  id?: string;
  parent_id: string;
  horizon: Horizon;
  title: string;
  reason: string;
  measurable_outcome: string;
  deadline: string;
  status: Goal["status"];
  progress: number;
};

function newDraft(): Draft {
  return {
    parent_id: "",
    horizon: "annual",
    title: "",
    reason: "",
    measurable_outcome: "",
    deadline: "",
    status: "active",
    progress: 0,
  };
}

function toDraft(g: Goal): Draft {
  return {
    id: g.id,
    parent_id: g.parent_id ?? "",
    horizon: g.horizon,
    title: g.title,
    reason: g.reason,
    measurable_outcome: g.measurable_outcome,
    deadline: g.deadline ?? "",
    status: g.status,
    progress: g.progress,
  };
}

// ------------------------------------------------------------------- tree --

type TreeNode = { goal: Goal; children: TreeNode[] };

function buildTree(goals: Goal[]) {
  const byId = new Map<string, TreeNode>();
  for (const g of goals) byId.set(g.id, { goal: g, children: [] });
  const roots: TreeNode[] = [];
  const orphans: TreeNode[] = [];
  for (const g of goals) {
    const node = byId.get(g.id)!;
    if (g.parent_id && byId.has(g.parent_id)) byId.get(g.parent_id)!.children.push(node);
    else if (g.parent_id) orphans.push(node);
    else roots.push(node);
  }
  return { roots, orphans };
}

// self + everything below it — can't be picked as its own ancestor
function excludedAncestors(goals: Goal[], rootId: string): Set<string> {
  const childByParent = new Map<string, string[]>();
  for (const g of goals) {
    if (!g.parent_id) continue;
    const list = childByParent.get(g.parent_id) ?? [];
    list.push(g.id);
    childByParent.set(g.parent_id, list);
  }
  const out = new Set<string>(rootId ? [rootId] : []);
  const stack = rootId ? [rootId] : [];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const c of childByParent.get(cur) ?? []) {
      if (!out.has(c)) {
        out.add(c);
        stack.push(c);
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ page --

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [cardErr, setCardErr] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadErr("");
    try {
      const res = await fetch("/api/goals", { cache: "no-store" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof d.error === "string" ? d.error : `failed to load goals (${res.status})`);
      }
      setGoals(Array.isArray(d.goals) ? (d.goals as Goal[]) : []);
    } catch (e) {
      setLoadErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function clearCardErr(id: string) {
    setCardErr((m) => ({ ...m, [id]: "" }));
  }

  async function markDone(g: Goal) {
    clearCardErr(g.id);
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: g.id, status: "done", progress: 100 }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof d.error === "string" ? d.error : `mark done failed (${res.status})`);
      }
      await load();
    } catch (e) {
      setCardErr((m) => ({ ...m, [g.id]: (e as Error).message }));
    }
  }

  async function remove(g: Goal) {
    if (!window.confirm(`Delete "${g.title}"? Its sub-goals are deleted with it.`)) return;
    clearCardErr(g.id);
    try {
      const res = await fetch(`/api/goals?id=${encodeURIComponent(g.id)}`, { method: "DELETE" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof d.error === "string" ? d.error : `delete failed (${res.status})`);
      }
      await load();
    } catch (e) {
      setCardErr((m) => ({ ...m, [g.id]: (e as Error).message }));
    }
  }

  const tree = goals ? buildTree(goals) : null;

  return (
    <>
      <TopBar
        kicker="WHERE AM I GOING"
        title="Direction & Goals"
        right={
          <button onClick={() => setEditing(newDraft())} className="btn-gold">
            <Plus className="h-4 w-4" /> New goal
          </button>
        }
      />
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        {loading && goals === null ? <div className="text-sm text-white/40">loading goals…</div> : null}

        {!loading && loadErr ? (
          <div className="panel-soft p-5">
            <div className="text-[13px] text-signal-red">{loadErr}</div>
            <button onClick={load} className="btn-ghost mt-3">
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
          </div>
        ) : null}

        {goals && goals.length === 0 && !loadErr ? (
          <div className="panel p-6">
            <div className="kicker mb-2">No goals yet</div>
            <p className="max-w-2xl text-[14px] leading-relaxed text-white/75">
              No goals yet. Start with one annual goal — what must be true in 12 months?
            </p>
            <p className="mt-1.5 text-[12.5px] text-white/45">
              The{" "}
              <Link href="/onboarding" className="text-gold/80 underline-offset-2 hover:text-gold hover:underline">
                onboarding interview
              </Link>{" "}
              can create goals too.
            </p>
            <button onClick={() => setEditing(newDraft())} className="btn-gold mt-4">
              <Plus className="h-4 w-4" /> New goal
            </button>
          </div>
        ) : null}

        {tree && tree.roots.length + tree.orphans.length > 0
          ? HORIZONS.map((h) => {
              const nodes = tree.roots.filter((n) => n.goal.horizon === h);
              if (!nodes.length) return null;
              return (
                <div key={h}>
                  <div className="kicker mb-2">{h} goals</div>
                  <div className="space-y-2">
                    {nodes.map((n) => (
                      <GoalNode
                        key={n.goal.id}
                        node={n}
                        onEdit={(g) => setEditing(toDraft(g))}
                        onDone={markDone}
                        onDelete={remove}
                        cardErr={cardErr}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          : null}

        {tree && tree.orphans.length > 0 ? (
          <div>
            <div className="kicker mb-2">Unlinked</div>
            <div className="space-y-2">
              {tree.orphans.map((n) => (
                <GoalNode
                  key={n.goal.id}
                  node={n}
                  onEdit={(g) => setEditing(toDraft(g))}
                  onDone={markDone}
                  onDelete={remove}
                  cardErr={cardErr}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {editing ? (
        <GoalSheet
          draft={editing}
          goals={goals ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      ) : null}
    </>
  );
}

// ------------------------------------------------------------------ node --

function GoalNode({
  node,
  onEdit,
  onDone,
  onDelete,
  cardErr,
}: {
  node: TreeNode;
  onEdit: (g: Goal) => void;
  onDone: (g: Goal) => void;
  onDelete: (g: Goal) => void;
  cardErr: Record<string, string>;
}) {
  return (
    <div>
      <GoalCard
        g={node.goal}
        onEdit={onEdit}
        onDone={onDone}
        onDelete={onDelete}
        err={cardErr[node.goal.id] ?? ""}
      />
      {node.children.length ? (
        <div className="ml-4 mt-2 space-y-2 border-l border-white/10 pl-3">
          {node.children.map((c) => (
            <GoalNode
              key={c.goal.id}
              node={c}
              onEdit={onEdit}
              onDone={onDone}
              onDelete={onDelete}
              cardErr={cardErr}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function GoalCard({
  g,
  onEdit,
  onDone,
  onDelete,
  err,
}: {
  g: Goal;
  onEdit: (g: Goal) => void;
  onDone: (g: Goal) => void;
  onDelete: (g: Goal) => void;
  err: string;
}) {
  return (
    <div className="panel-soft p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-[15px] font-semibold leading-snug text-white">{g.title}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="chip-deepblue text-[10px]">{g.horizon}</span>
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[10px] uppercase tracking-wider",
                g.status === "active"
                  ? "bg-gold/15 text-gold-soft"
                  : g.status === "done"
                    ? "bg-signal-green/15 text-signal-green"
                    : "bg-white/10 text-white/45",
              )}
            >
              {g.status}
            </span>
            <span className="text-[11px] text-white/35">{fmtDeadline(g.deadline)}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <IconBtn title="Mark done" onClick={() => onDone(g)} disabled={g.status === "done"}>
            <CheckCircle2 className="h-3.5 w-3.5" />
          </IconBtn>
          <IconBtn title="Edit" onClick={() => onEdit(g)}>
            <Pencil className="h-3.5 w-3.5" />
          </IconBtn>
          <IconBtn title="Delete" danger onClick={() => onDelete(g)}>
            <Trash2 className="h-3.5 w-3.5" />
          </IconBtn>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2.5">
        <ProgressBar value={g.progress} className="flex-1" />
        <span className="w-9 shrink-0 text-right font-mono text-[10px] text-white/40">{g.progress}%</span>
      </div>
      {g.reason ? <p className="mt-2.5 text-[12.5px] leading-relaxed text-white/60">{g.reason}</p> : null}
      {g.measurable_outcome ? (
        <p className="mt-1.5 border-l-2 border-gold/50 pl-2 text-[12px] leading-relaxed text-white/55">
          <span className="text-gold/70">done looks like:</span> {g.measurable_outcome}
        </p>
      ) : null}
      {err ? <div className="mt-2 text-[12px] text-signal-red">{err}</div> : null}
    </div>
  );
}

function IconBtn({
  title,
  onClick,
  children,
  danger,
  disabled,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "btn-ghost !rounded-lg !px-2 !py-1.5",
        danger && "!border-signal-red/40 !text-signal-red hover:!border-signal-red hover:!text-signal-red",
      )}
    >
      {children}
    </button>
  );
}

function ProgressBar({ value, className }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("h-1 w-full overflow-hidden rounded-full bg-white/10", className)}>
      <div
        className={cn("h-full rounded-full transition-all", pct >= 100 ? "bg-signal-green" : "bg-gold")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ----------------------------------------------------------------- modal --

function GoalSheet({
  draft,
  goals,
  onClose,
  onSaved,
}: {
  draft: Draft;
  goals: Goal[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [d, setD] = useState<Draft>(draft);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const excluded = excludedAncestors(goals, d.id ?? "");
  const parentOptions = goals.filter((g) => !excluded.has(g.id));

  async function save() {
    if (!d.title.trim()) {
      setErr("title is required");
      return;
    }
    setSaving(true);
    setErr("");
    try {
      const body: Record<string, unknown> = {
        parent_id: d.parent_id || null,
        horizon: d.horizon,
        title: d.title.trim(),
        reason: d.reason,
        measurable_outcome: d.measurable_outcome,
        deadline: d.deadline || null,
        status: d.status,
        progress: Math.max(0, Math.min(100, Math.round(d.progress || 0))),
        track_id: null,
      };
      if (d.id) body.id = d.id;
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : `save failed (${res.status})`);
      }
      onSaved();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/60 p-4 sm:place-items-center">
      <div className="panel w-full max-w-xl p-5">
        <div className="kicker mb-3">{d.id ? "Edit goal" : "New goal"}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <div className="kicker mb-1.5">Title *</div>
            <input
              value={d.title}
              onChange={(e) => setD({ ...d, title: e.target.value })}
              className="field"
              placeholder="What must be true?"
            />
          </label>
          <label className="block">
            <div className="kicker mb-1.5">Horizon</div>
            <select
              value={d.horizon}
              onChange={(e) => setD({ ...d, horizon: e.target.value as Horizon })}
              className="field"
            >
              {HORIZONS.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <div className="kicker mb-1.5">Serves this bigger goal</div>
            <select
              value={d.parent_id}
              onChange={(e) => setD({ ...d, parent_id: e.target.value })}
              className="field"
            >
              <option value="">— none (top-level goal) —</option>
              {parentOptions.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({g.horizon})
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <div className="kicker mb-1.5">Reason — why it matters</div>
            <textarea
              value={d.reason}
              onChange={(e) => setD({ ...d, reason: e.target.value })}
              rows={3}
              className="field resize-y leading-relaxed"
            />
          </label>
          <label className="block sm:col-span-2">
            <div className="kicker mb-1.5">Measurable outcome (what &quot;done&quot; looks like)</div>
            <input
              value={d.measurable_outcome}
              onChange={(e) => setD({ ...d, measurable_outcome: e.target.value })}
              className="field"
            />
          </label>
          <label className="block">
            <div className="kicker mb-1.5">Deadline</div>
            <input
              type="date"
              value={d.deadline}
              onChange={(e) => setD({ ...d, deadline: e.target.value })}
              className="field"
            />
          </label>
          <label className="block">
            <div className="kicker mb-1.5">Progress (0–100)</div>
            <input
              type="number"
              min={0}
              max={100}
              value={d.progress}
              onChange={(e) => setD({ ...d, progress: Number(e.target.value) || 0 })}
              className="field"
            />
          </label>
          <label className="block sm:col-span-2">
            <div className="kicker mb-1.5">Status</div>
            <select
              value={d.status}
              onChange={(e) => setD({ ...d, status: e.target.value as Goal["status"] })}
              className="field"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        {err ? <div className="mt-3 text-[12px] text-signal-red">{err}</div> : null}
        <div className="mt-4 flex items-center justify-end gap-2">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <button onClick={save} className="btn-gold" disabled={saving}>
            {saving ? "Saving…" : "Save goal"}
          </button>
        </div>
      </div>
    </div>
  );
}
