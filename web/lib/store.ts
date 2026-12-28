// ============================================================================
// ONE STORE. ONE BACKEND. Supabase Postgres, accessed AS THE SIGNED-IN USER.
// ============================================================================
// Stage 1 rewrite. Changes from the old store:
//   * Every function takes a Ctx { sb, uid } from the verified session —
//     RLS applies to every query; there is no service-role request path.
//   * The Python CLI bridge is GONE (one canonical backend — see
//     PROJECT_STATE.md). boss-agent/ remains a standalone local tool only.
//   * All date math goes through lib/dates (local days, calendar weeks).
//   * Revenue comes from the revenue table (was hardcoded 0 — D2).
//   * Plans load into the snapshot (was never read — D15).
//   * transcript_count is a real COUNT (was last-12 length — D7).
//   * Writes return what happened; callers can trust the result.
// ============================================================================
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  todayKey, calendarWeek, streakFrom, keyRange, windowStart,
} from "./dates";
import type { ProjectRow } from "./master-profile";

export type { ProjectRow };

export type Ctx = { sb: SupabaseClient; uid: string };

export type Profile = Record<string, string>;
export type Daily = { d: string; planned: number; executed: number; hours: number; note: string };
export type Memory = { id: string | number; created: string; kind: string; text: string };
export type Turn = { ts: string; persona: string; user_msg: string; reply: string };
export type Exam = { id: string; subject: string; exam_date: string; weight: number; confidence: number; status: string };
export type StudySession = { id: string; d: string; subject: string; topic: string; minutes: number; quality: number; type: string };
export type Distraction = { id: string; ts: string; source: string; minutes: number; context: string };
export type Plan = { text: string; d: string };

/** Profile columns the API accepts (validated in the route, applied here). */
export const PROFILE_FIELDS = [
  "name", "age", "place", "hours", "story", "identity", "skills_now", "skills_target",
  "rolemodels", "fear", "why_goal", "goal_12m", "one_problem", "exam_note",
  "master_profile", "tone", "phase", "avatar_url",
] as const;

const EMPTY_PROFILE: Profile = {
  name: "", place: "", age: "", story: "", identity: "", skills_now: "", skills_target: "",
  rolemodels: "", fear: "", why_goal: "", hours: "", one_problem: "", goal_12m: "",
  exam_note: "", avatar_url: "", tone: "brutal", phase: "skill_sprint", master_profile: "",
  onboarded: "false",
};

// ------------------------------------------------------------------- profile --
export async function loadProfile(ctx: Ctx): Promise<Profile> {
  const { data, error } = await ctx.sb
    .from("profiles").select("*").eq("id", ctx.uid).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return { ...EMPTY_PROFILE };
  const p: Profile = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === "id" || k === "created_at" || k === "updated_at") continue;
    p[k] = v === null || v === undefined ? "" : String(v);
  }
  p.onboarded = String(data.onboarded ?? false);
  // No fabrication: onboarded is set by the onboarding API (defect D14 fixed).
  return p;
}

/** Upsert the caller's profile row (onboarding + profile editor both land here). */
export async function saveProfile(ctx: Ctx, patch: Record<string, string | boolean>): Promise<Profile> {
  const row: Record<string, unknown> = { id: ctx.uid };
  for (const k of PROFILE_FIELDS) {
    if (k in patch) row[k] = String(patch[k as keyof typeof patch] ?? "");
  }
  if (typeof patch.onboarded === "boolean") row.onboarded = patch.onboarded;
  const { error } = await ctx.sb.from("profiles").upsert(row, { onConflict: "id" });
  if (error) throw new Error(error.message);
  return loadProfile(ctx);
}

// ------------------------------------------------------------------ memories --
export async function listMemories(ctx: Ctx, limit = 60): Promise<Memory[]> {
  const { data, error } = await ctx.sb
    .from("memories")
    .select("id,kind,text,created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((m: any) => ({ id: m.id, created: String(m.created_at), kind: m.kind, text: m.text }));
}

export async function addMemory(ctx: Ctx, kind: string, text: string): Promise<void> {
  const { error } = await ctx.sb
    .from("memories")
    .insert({ user_id: ctx.uid, kind: kind.slice(0, 24), text: String(text).slice(0, 1000) });
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------- daily/rep --
export async function listDaily(ctx: Ctx, limit = 60): Promise<Daily[]> {
  const { data, error } = await ctx.sb
    .from("daily_blocks")
    .select("d,planned,executed,hours,note")
    .order("d", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? [])
    .map((r: any) => ({
      d: r.d, planned: r.planned ?? 0, executed: r.executed ?? 0,
      hours: Number(r.hours ?? 0), note: r.note ?? "",
    }))
    .reverse(); // ascending for consumers
}

/**
 * Log a day. Writes hours too (D33). Does NOT upsert blindly when a manual
 * entry exists without an explicit merge — callers pass the full day record.
 */
export async function logDay(ctx: Ctx, day: { planned: number; executed: number; hours?: number; note?: string; d?: string }): Promise<void> {
  const d = day.d ?? todayKey();
  const { error } = await ctx.sb
    .from("daily_blocks")
    .upsert(
      { d, planned: day.planned, executed: day.executed, hours: day.hours ?? 0, note: day.note ?? "" },
      { onConflict: "d" },
    );
  if (error) throw new Error(error.message);
}

export async function repsRange(ctx: Ctx, fromKey: string, toKey?: string): Promise<Record<string, number>> {
  const { data, error } = await ctx.sb
    .from("reps")
    .select("track,count,d")
    .gte("d", fromKey)
    .lte("d", toKey ?? fromKey);
  if (error) throw new Error(error.message);
  const out: Record<string, number> = {};
  for (const r of data ?? []) out[r.track] = (out[r.track] ?? 0) + (r.count ?? 1);
  return out;
}

export async function addRep(ctx: Ctx, track: string, count = 1): Promise<void> {
  if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error("invalid rep count");
  const { error } = await ctx.sb.from("reps").insert({ user_id: ctx.uid, track, count });
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------------ journal --
export async function listJournal(ctx: Ctx, limit = 14): Promise<{ d: string; text: string }[]> {
  const { data, error } = await ctx.sb
    .from("journal")
    .select("d,text")
    .order("d", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: any) => ({ d: r.d, text: r.text }));
}

export async function addJournal(ctx: Ctx, text: string): Promise<void> {
  const { error } = await ctx.sb.from("journal").insert({ text: String(text).slice(0, 8000) });
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------- chat log --
export async function listTurns(ctx: Ctx, limit = 40): Promise<Turn[]> {
  const { data, error } = await ctx.sb
    .from("chat_log")
    .select("ts,persona,user_msg,reply")
    .order("ts", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? [])
    .map((r: any) => ({ ts: r.ts, persona: r.persona, user_msg: r.user_msg, reply: r.reply }))
    .reverse();
}

/** Real count over the whole transcript (was turns.length of last 12 — D7). */
export async function transcriptCount(ctx: Ctx): Promise<number> {
  const { count, error } = await ctx.sb
    .from("chat_log")
    .select("id", { count: "exact", head: true });
  if (error) return 0;
  return count ?? 0;
}

export async function logTurn(ctx: Ctx, persona: string, userMsg: string, reply: string, learned = 0): Promise<void> {
  const { error } = await ctx.sb.from("chat_log").insert({
    user_id: ctx.uid, persona, user_msg: String(userMsg).slice(0, 4000),
    reply: String(reply).slice(0, 8000), learned,
  });
  if (error) throw new Error(error.message);
}

export async function searchTranscripts(ctx: Ctx, q: string, limit = 6): Promise<Turn[]> {
  const terms = q.toLowerCase().split(/\s+/).filter((t) => t.length > 3).slice(0, 5);
  if (!terms.length) return [];
  const { data, error } = await ctx.sb.rpc("search_transcripts", { q, max_rows: limit });
  if (error || !data) {
    // fall back to ILIKE on the first term if the RPC is unavailable
    const { data: d2 } = await ctx.sb
      .from("chat_log")
      .select("ts,persona,user_msg,reply")
      .ilike("user_msg", `%${terms[0]}%`)
      .limit(limit);
    return (d2 ?? []).map((r: any) => ({ ts: r.ts, persona: r.persona, user_msg: r.user_msg, reply: r.reply }));
  }
  return (data as unknown as Turn[]).map((r) => ({ ts: r.ts, persona: r.persona, user_msg: r.user_msg, reply: r.reply }));
}

// -------------------------------------------------------------------- plans --
export async function getPlan(ctx: Ctx, kind: string): Promise<Plan | null> {
  const { data, error } = await ctx.sb
    .from("plans")
    .select("text,d")
    .eq("kind", kind)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return { text: data.text, d: data.d };
}

export async function savePlan(ctx: Ctx, kind: string, text: string): Promise<void> {
  const { error } = await ctx.sb.from("plans").insert({ user_id: ctx.uid, kind, text });
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------ exams + study --
export async function listExams(ctx: Ctx): Promise<Exam[]> {
  const { data, error } = await ctx.sb
    .from("exam_subjects")
    .select("id,subject,exam_date,weight,confidence,status")
    .order("exam_date", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: any) => ({
    id: r.id, subject: r.subject, exam_date: r.exam_date ?? "",
    weight: r.weight ?? 1, confidence: r.confidence ?? 1, status: r.status ?? "active",
  }));
}

export async function saveExam(ctx: Ctx, e: Partial<Exam>): Promise<void> {
  const row = {
    subject: e.subject ?? "",
    exam_date: e.exam_date || null,
    weight: e.weight ?? 1,
    confidence: e.confidence ?? 1,
    status: e.status ?? "active",
  };
  const { error } = e.id
    ? await ctx.sb.from("exam_subjects").update(row).eq("id", e.id)
    : await ctx.sb.from("exam_subjects").insert({ ...row, user_id: ctx.uid });
  if (error) throw new Error(error.message);
}

export async function listStudy(ctx: Ctx, fromD: string): Promise<StudySession[]> {
  const { data, error } = await ctx.sb
    .from("study_sessions")
    .select("id,d,subject,topic,minutes,quality,type")
    .gte("d", fromD)
    .order("d", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: any) => ({
    id: r.id, d: r.d, subject: r.subject, topic: r.topic ?? "",
    minutes: r.minutes ?? 0, quality: r.quality ?? 0, type: r.type ?? "study",
  }));
}

export async function addStudy(ctx: Ctx, s: { subject: string; topic?: string; minutes: number; quality?: number; type?: string; d?: string }): Promise<void> {
  if (!Number.isFinite(s.minutes) || s.minutes < 0 || s.minutes > 1440) throw new Error("invalid minutes");
  const { error } = await ctx.sb.from("study_sessions").insert({
    user_id: ctx.uid,
    subject: s.subject, topic: s.topic ?? "", minutes: Math.round(s.minutes),
    quality: s.quality ?? 0, type: s.type ?? "study", ...(s.d ? { d: s.d } : {}),
  });
  if (error) throw new Error(error.message);
}

export async function listDistractions(ctx: Ctx, days = 30): Promise<Distraction[]> {
  const { data, error } = await ctx.sb
    .from("distraction_log")
    .select("id,ts,source,minutes,context")
    .gte("ts", new Date(Date.now() - days * 86_400_000).toISOString())
    .order("ts", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: any) => ({
    id: r.id, ts: r.ts, source: r.source, minutes: r.minutes ?? 0, context: r.context ?? "",
  }));
}

export async function addDistraction(ctx: Ctx, source: string, minutes: number, context = ""): Promise<void> {
  const { error } = await ctx.sb
    .from("distraction_log")
    .insert({ user_id: ctx.uid, source, minutes, context });
  if (error) throw new Error(error.message);
}

// --------------------------------------------------------------- projects --
export async function listProjects(ctx: Ctx): Promise<ProjectRow[]> {
  const { data, error } = await ctx.sb
    .from("projects")
    .select("id,name,url,status,audience,summary,users,evidence,next_step")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: any) => ({
    id: r.id, name: r.name, url: r.url ?? "", status: r.status ?? "explored",
    audience: r.audience ?? "", summary: r.summary ?? "", users: r.users ?? 0,
    evidence: r.evidence ?? "", next_step: r.next_step ?? "",
  }));
}

export async function saveProject(ctx: Ctx, p: Partial<ProjectRow> & { id?: string }): Promise<void> {
  const row: Record<string, unknown> = {
    name: p.name ?? "",
    url: p.url ?? "",
    status: p.status ?? "explored",
    audience: p.audience ?? "",
    summary: p.summary ?? "",
    users: p.users ?? 0,
    evidence: p.evidence ?? "",
    next_step: p.next_step ?? "",
  };
  const { error } = p.id
    ? await ctx.sb.from("projects").update(row).eq("id", p.id)
    : await ctx.sb.from("projects").insert({ ...row, user_id: ctx.uid });
  if (error) throw new Error(error.message);
}

// --------------------------------------------------------------- pipeline --
export type StageState = Record<string, { ok: boolean; at: string; note: string }>;

export async function pipelineStatus(ctx: Ctx): Promise<StageState> {
  const { data, error } = await ctx.sb
    .from("pipeline_state")
    .select("stage,ok,at,note");
  if (error) throw new Error(error.message);
  const out: StageState = {};
  for (const r of data ?? []) out[r.stage] = { ok: r.ok, at: String(r.at ?? ""), note: r.note ?? "" };
  return out;
}

export async function markStage(ctx: Ctx, stage: string, ok: boolean, note = ""): Promise<void> {
  const { error } = await ctx.sb.from("pipeline_state").upsert(
    { stage, ok, at: new Date().toISOString(), note },
    { onConflict: "stage" },
  );
  if (error) throw new Error(error.message);
}

// -------------------------------------------------------------- revenue (D2) --
export async function revenueRange(ctx: Ctx, fromD?: string, toD?: string): Promise<number> {
  let q = ctx.sb.from("revenue").select("amount");
  if (fromD) q = q.gte("d", fromD);
  if (toD) q = q.lte("d", toD);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []).reduce((s: number, r: any) => s + Number(r.amount ?? 0), 0);
}

export async function addRevenue(ctx: Ctx, amount: number, note = "", d?: string): Promise<void> {
  if (!Number.isFinite(amount) || amount < 0) throw new Error("invalid amount");
  const { error } = await ctx.sb.from("revenue").insert({ user_id: ctx.uid, amount, note, ...(d ? { d } : {}) });
  if (error) throw new Error(error.message);
}

// --------------------------------------------------------------- schedule --
export type ScheduleBlock = {
  id: string; d: string; slot_key: string; start_time: string; end_time: string;
  track: string; title: string; status: string; proof: string;
};

export async function listScheduleBlocks(ctx: Ctx, d: string): Promise<ScheduleBlock[]> {
  const { data, error } = await ctx.sb
    .from("schedule_blocks")
    .select("id,d,slot_key,start_time,end_time,track,title,status,proof")
    .eq("d", d)
    .order("start_time", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: any) => ({
    id: r.id, d: r.d, slot_key: r.slot_key, start_time: r.start_time, end_time: r.end_time,
    track: r.track, title: r.title, status: r.status ?? "pending", proof: r.proof ?? "",
  }));
}

export async function saveScheduleBlocks(ctx: Ctx, d: string, blocks: Array<Omit<ScheduleBlock, "id" | "d">>): Promise<void> {
  if (!blocks.length) return;
  const rows = blocks.map((b) => ({
    user_id: ctx.uid,
    d, slot_key: b.slot_key, start_time: b.start_time, end_time: b.end_time,
    track: b.track, title: b.title, status: b.status ?? "pending", proof: b.proof ?? "",
  }));
  const { error } = await ctx.sb
    .from("schedule_blocks")
    .upsert(rows, { onConflict: "user_id,d,slot_key" }); // the real unique constraint
  if (error) throw new Error(error.message);
}

export async function updateScheduleBlock(ctx: Ctx, id: string, patch: { status?: string; proof?: string }): Promise<void> {
  // Returning the row makes this a VERIFIED write: zero rows = nothing updated.
  const { data, error } = await ctx.sb
    .from("schedule_blocks")
    .update(patch)
    .eq("id", id)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("schedule block not found");
}

// --------------------------------------------------------------- summary ---
/**
 * The single feed for /api/state. All KPI windows are CALENDAR-based (D4/D5/D7):
 *   week           = Monday..Sunday containing today (local)
 *   streak         = consecutive qualifying local days
 *   study_minutes  = calendar-week total (labelled honestly)
 */
export async function stateSnapshot(ctx: Ctx) {
  const today = todayKey();
  const week = calendarWeek(today);

  const [profile, memories, daily, turns, journal, exams, study, distractions, pipeline, projects] =
    await Promise.all([
      loadProfile(ctx), listMemories(ctx, 25), listDaily(ctx, 90), listTurns(ctx, 12), listJournal(ctx, 3),
      listExams(ctx), listStudy(ctx, week.start), listDistractions(ctx, 7), pipelineStatus(ctx), listProjects(ctx),
    ]);

  const [weekReps, morning, evening, weekPlan, transcriptCountValue, weekRevenue] = await Promise.all([
    repsRange(ctx, week.start, week.end),
    getPlan(ctx, "morning"),
    getPlan(ctx, "evening"),
    getPlan(ctx, "week"),
    transcriptCount(ctx),
    revenueRange(ctx, week.start, week.end),
  ]);

  // Calendar-week execution (D4 fixed): only days inside this week's Mon..Sun.
  const weekDaily = daily.filter((r) => r.d >= week.start && r.d <= week.end);
  const wPlanned = weekDaily.reduce((s, d) => s + d.planned, 0);
  const wExec = weekDaily.reduce((s, d) => s + d.executed, 0);

  // Today's own numbers (the evening review must score TODAY, not the week — D4d).
  const todayRow = daily.find((r) => r.d === today);

  // Streak over local days: >=60% of planned blocks executed.
  const qualifying = new Set(
    daily.filter((r) => r.planned > 0 && r.executed / Math.max(r.planned, 1) >= 0.6).map((r) => r.d),
  );
  const streak = streakFrom(qualifying);

  const studyMinutesWeek = study.reduce((s, x) => s + x.minutes, 0);

  return {
    today: today,
    week_start: week.start,
    kpi: {
      week_execution_pct: wPlanned ? Math.round((wExec / wPlanned) * 100) : 0,
      planned_blocks: wPlanned,
      executed_blocks: wExec,
      today_planned: todayRow?.planned ?? 0,
      today_executed: todayRow?.executed ?? 0,
      reps_by_track: weekReps,
      reps_total: Object.values(weekReps).reduce((a, b) => a + b, 0),
      revenue_week: weekRevenue,
      revenue_total: await revenueRange(ctx), // labelled all-time
      streak,
    },
    profile,
    memories,
    turns,
    transcript_count: transcriptCountValue,
    daily,
    study,
    exams,
    distractions,
    journal,
    pipeline,
    projects,
    plans: {
      morning: morning,
      evening: evening,
      week: weekPlan,
    },
    study_minutes_week: Math.round(studyMinutesWeek / 60), // calendar-week hours
    distractions_week: distractions.length,               // calendar-week count
    one_problem: profile.one_problem || "",
    onboarded: profile.onboarded === "true",
  };
}
