// ============================================================================
// DOLAS STORE — goals, tracks, and the planning entities (Stage 2/3).
// Same rules as store.ts: session-scoped Ctx, RLS-enforced, honest writes.
// ============================================================================
import type { SupabaseClient } from "@supabase/supabase-js";

export type Ctx = { sb: SupabaseClient; uid: string };

// ------------------------------------------------------------------- goals --
export type Horizon = "annual" | "quarterly" | "monthly" | "weekly" | "daily";

export type Goal = {
  id: string;
  parent_id: string | null;
  horizon: Horizon;
  title: string;
  reason: string;             // why it matters (brief §2: every goal has a reason)
  measurable_outcome: string; // what "done" looks like
  deadline: string | null;    // YYYY-MM-DD
  track_id: string | null;
  status: "active" | "done" | "paused" | "dropped";
  progress: number;           // 0..100
  sort_order: number;
  created_at?: string;
};

export async function listGoals(ctx: Ctx): Promise<Goal[]> {
  const { data, error } = await ctx.sb
    .from("goals")
    .select("id,parent_id,horizon,title,reason,measurable_outcome,deadline,track_id,status,progress,sort_order,created_at")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Goal[];
}

export type GoalPatch = Partial<Omit<Goal, "id" | "created_at">> & { id?: string };

export async function saveGoal(ctx: Ctx, g: GoalPatch): Promise<Goal> {
  const row: Record<string, unknown> = {};
  for (const k of ["parent_id", "horizon", "title", "reason", "measurable_outcome", "deadline", "track_id", "status", "progress", "sort_order"] as const) {
    if (k in g) row[k] = g[k];
  }
  if (g.id) {
    const { data, error } = await ctx.sb.from("goals").update(row).eq("id", g.id).select("*");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error("goal not found"); // verified write
    return data[0] as Goal;
  }
  if (!row.title) throw new Error("goal title required");
  if (!row.horizon) row.horizon = "annual";
  row.user_id = ctx.uid; // RLS with-check requires the session uid on the new row
  const { data, error } = await ctx.sb.from("goals").insert(row).select("*");
  if (error) throw new Error(error.message);
  return data[0] as Goal;
}

export async function deleteGoal(ctx: Ctx, id: string): Promise<void> {
  const { data, error } = await ctx.sb.from("goals").delete().eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("goal not found");
}

// ------------------------------------------------------------------- tracks --
export type Track = {
  id: string;
  slug: string;
  name: string;
  long_term_objective: string;
  time_budget_hours_week: number;
  priority: number;
  status: "active" | "paused" | "archived";
  is_default: boolean;
};

export async function listTracks(ctx: Ctx): Promise<Track[]> {
  const { data, error } = await ctx.sb
    .from("dev_tracks")
    .select("id,slug,name,long_term_objective,time_budget_hours_week,priority,status,is_default")
    .neq("status", "archived")
    .order("priority", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Track[];
}

export async function saveTrack(ctx: Ctx, t: Partial<Track> & { slug?: string }): Promise<Track> {
  const row: Record<string, unknown> = {};
  for (const k of ["slug", "name", "long_term_objective", "time_budget_hours_week", "priority", "status"] as const) {
    if (k in t) row[k] = t[k];
  }
  if (t.id) {
    const { data, error } = await ctx.sb.from("dev_tracks").update(row).eq("id", t.id).select("*");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error("track not found");
    return data[0] as Track;
  }
  if (!row.slug || !row.name) throw new Error("track slug and name required");
  row.user_id = ctx.uid; // RLS with-check requires the session uid on the new row
  const { data, error } = await ctx.sb.from("dev_tracks").insert(row).select("*");
  if (error) throw new Error(error.message);
  return data[0] as Track;
}

// ------------------------------------------------------------ onboarding json --
export type OnboardingAnswers = {
  procrastination_patterns?: string;
  focus_difficulties?: string;
  learning_preferences?: string;
  energy_patterns?: string;
  motivation_triggers?: string;
  previous_failures?: string;
  [k: string]: unknown;
};

export async function loadOnboardingAnswers(ctx: Ctx): Promise<OnboardingAnswers> {
  const { data, error } = await ctx.sb
    .from("profiles")
    .select("onboarding_answers")
    .eq("id", ctx.uid)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.onboarding_answers ?? {}) as OnboardingAnswers;
}

export async function mergeOnboardingAnswers(ctx: Ctx, patch: OnboardingAnswers): Promise<OnboardingAnswers> {
  const current = await loadOnboardingAnswers(ctx);
  const merged = { ...current, ...patch };
  const { error } = await ctx.sb
    .from("profiles")
    .update({ onboarding_answers: merged })
    .eq("id", ctx.uid);
  if (error) throw new Error(error.message);
  return merged;
}
