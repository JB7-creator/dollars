// ============================================================================
// ONE STORE. Two backends:
//   * Supabase (when configured)  -> what runs on Netlify, works from a phone
//   * Python CLI bridge           -> local dev with boss-agent/ running
// Reads prefer Supabase; writes always go to whichever backend is configured.
// ============================================================================
import { sbAdmin, supabaseConfigured, ownerId } from "./supabase";
import { bossCli } from "./boss";
import type { ProjectRow } from "./master-profile";

export type { ProjectRow };

export type Profile = Record<string, string>;
export type Daily = { d: string; planned: number; executed: number; hours: number; note: string };
export type Memory = { id: string | number; created: string; kind: string; text: string };
export type Turn = { ts: string; persona: string; user_msg: string; reply: string };
export type Exam = { id: string; subject: string; exam_date: string; weight: number; confidence: number; status: string };
export type StudySession = { id: string; d: string; subject: string; topic: string; minutes: number; quality: number; type: string };
export type Distraction = { id: string; ts: string; source: string; minutes: number; context: string };

const EMPTY_PROFILE: Profile = {
  name: "", place: "", age: "", story: "", identity: "", skills_now: "", skills_target: "",
  rolemodels: "", fear: "", why_goal: "", hours: "", one_problem: "", goal_12m: "",
  exam_note: "", avatar_url: "", tone: "brutal", onboarded: "false",
};

/** The Python agent uses legacy key names; the web schema uses the full set. */
function normalize(p: Profile): Profile {
  const out: Profile = { ...EMPTY_PROFILE };
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || v === null) continue;
    out[k] = String(v);
  }
  if (p.why && !out.why_goal) out.why_goal = p.why;
  if (!out.goal_12m) out.goal_12m = "";
  if (String(out.onboarded) !== "true" && out.name) out.onboarded = "true";
  return out;
}

export function backend(): "supabase" | "python" {
  return supabaseConfigured && ownerId() ? "supabase" : "python";
}

// In Python mode every helper is a separate process spawn (~1s each). One snapshot
// per request, shared by every reader, keeps /api/state under a second.
let _pyCache: { at: number; payload: Record<string, any> | null } | null = null;
let _pyInflight: Promise<Record<string, any>> | null = null;

async function pythonState(ttlMs = 1500): Promise<Record<string, any>> {
  if (_pyCache && Date.now() - _pyCache.at < ttlMs) return _pyCache.payload ?? {};
  if (_pyInflight) return _pyInflight; // all readers in one request share ONE spawn
  _pyInflight = (async () => {
    try {
      const out = await bossCli(["state"]);
      const payload = JSON.parse(out.slice(out.indexOf("{")));
      _pyCache = { at: Date.now(), payload };
      return payload;
    } catch {
      _pyCache = { at: Date.now(), payload: null };
      return {} as Record<string, any>;
    } finally {
      _pyInflight = null;
    }
  })();
  return _pyInflight;
}

/** Call after any Python write so the next read sees it. */
export function invalidatePyCache() {
  _pyCache = null;
  _pyInflight = null;
}

function py<T>(payload: Record<string, any>, key: string, fallback: T): T {
  const v = payload?.[key];
  return (v ?? fallback) as T;
}

// ------------------------------------------------------------------- profile --
export async function loadProfile(): Promise<Profile> {
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin().from("profiles").select("*").eq("id", ownerId()).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return { ...EMPTY_PROFILE };
    const p: Profile = {};
    for (const [k, v] of Object.entries(data)) {
      if (k === "id" || k === "created_at" || k === "updated_at") continue;
      p[k] = v === null || v === undefined ? "" : String(v);
    }
    p.onboarded = String(data.onboarded ?? false);
    return normalize(p);
  }
  const j = await pythonState();
  return normalize(py(j, "profile", {} as Profile));
}

/** Called by onboarding AND by the profile editor. This is the gate key. */
export async function saveProfile(patch: Profile): Promise<Profile> {
  if (backend() === "supabase") {
    const row: Record<string, unknown> = { id: ownerId() };
    for (const [k, v] of Object.entries(EMPTY_PROFILE)) {
      if (k in patch) row[k] = patch[k] === undefined ? v : patch[k];
    }
    // pass through unknown columns too (future-proof)
    for (const [k, v] of Object.entries(patch)) {
      if (!(k in row)) row[k] = v;
    }
    const { error } = await sbAdmin().from("profiles").upsert(row, { onConflict: "id" });
    if (error) throw new Error(error.message);
    return loadProfile();
  }
  const args = ["profile", "--json", JSON.stringify(patch)];
  const out = await bossCli(args);
  try {
    const j = JSON.parse(out.slice(out.indexOf("{")));
    return normalize(j as Profile);
  } catch {
    return { ...EMPTY_PROFILE, ...patch };
  }
}

// ------------------------------------------------------------------ memories --
const MEM_KEYS = new Set(["kind", "text"]);
export async function listMemories(limit = 60): Promise<Memory[]> {
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin()
      .from("memories")
      .select("id,kind,text,created_at")
      .eq("user_id", ownerId())
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []).map((m) => ({ id: m.id, created: String(m.created_at), kind: m.kind, text: m.text }));
  }
  const j = await pythonState();
  return py(j, "memories", [] as Memory[]);
}

export async function addMemory(kind: string, text: string): Promise<void> {
  const k = kind in MEM_KEYS || true ? kind : "situation";
  if (backend() === "supabase") {
    const { error } = await sbAdmin()
      .from("memories")
      .insert({ user_id: ownerId(), kind: k.slice(0, 24), text: String(text).slice(0, 1000) });
    if (error) throw new Error(error.message);
    return;
  }
  await bossCli(["remember", k.slice(0, 24), String(text)]);
}

// ---------------------------------------------------------------- daily/rep --
export async function listDaily(limit = 35): Promise<Daily[]> {
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin()
      .from("daily_blocks")
      .select("d,planned,executed,hours,note")
      .eq("user_id", ownerId())
      .order("d", { ascending: true })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      d: r.d, planned: r.planned ?? 0, executed: r.executed ?? 0,
      hours: Number(r.hours ?? 0), note: r.note ?? "",
    }));
  }
  const j = await pythonState();
  return py(j, "daily", [] as Daily[]);
}

export async function logDay(planned: number, executed: number, note = ""): Promise<void> {
  if (backend() === "supabase") {
    const d = new Date().toISOString().slice(0, 10);
    const { error } = await sbAdmin()
      .from("daily_blocks")
      .upsert({ user_id: ownerId(), d, planned, executed, note }, { onConflict: "user_id,d" });
    if (error) throw new Error(error.message);
    return;
  }
  // local CLI is: log <planned> <executed> [note]
  await bossCli(["log", String(planned), String(executed), String(note)]);
}

export async function repsRange(days = 7): Promise<Record<string, number>> {
  if (backend() === "supabase") {
    const start = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    const { data, error } = await sbAdmin()
      .from("reps")
      .select("track,count,d")
      .eq("user_id", ownerId())
      .gte("d", start);
    if (error) throw new Error(error.message);
    const out: Record<string, number> = {};
    for (const r of data ?? []) out[r.track] = (out[r.track] ?? 0) + (r.count ?? 1);
    return out;
  }
  const j = await pythonState();
  return py(j, "kpi", {} as { reps_by_track?: Record<string, number> }).reps_by_track ?? {};
}

export async function addRep(track: string, count = 1): Promise<void> {
  if (backend() === "supabase") {
    const { error } = await sbAdmin().from("reps").insert({ user_id: ownerId(), track, count });
    if (error) throw new Error(error.message);
    return;
  }
  await bossCli(["rep", track, String(count)]);
}

// ------------------------------------------------------------------ journal --
export async function listJournal(limit = 14): Promise<{ d: string; text: string }[]> {
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin()
      .from("journal")
      .select("d,text")
      .eq("user_id", ownerId())
      .order("d", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({ d: r.d, text: r.text }));
  }
  const j = await pythonState();
  return py(j, "journal", [] as { d: string; text: string }[]);
}

export async function addJournal(text: string): Promise<void> {
  if (backend() === "supabase") {
    const { error } = await sbAdmin().from("journal").insert({ user_id: ownerId(), text: String(text).slice(0, 8000) });
    if (error) throw new Error(error.message);
    return;
  }
  await bossCli(["journal", String(text)]);
}

// ---------------------------------------------------------------- chat log --
export async function listTurns(limit = 40): Promise<Turn[]> {
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin()
      .from("chat_log")
      .select("ts,persona,user_msg,reply")
      .eq("user_id", ownerId())
      .order("ts", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({ ts: r.ts, persona: r.persona, user_msg: r.user_msg, reply: r.reply })).reverse();
  }
  const j = await pythonState();
  return py(j, "turns", [] as Turn[]);
}

export async function transcriptCount(): Promise<number> {
  return (await listTurns(500)).length;
}

export async function logTurn(persona: string, userMsg: string, reply: string, learned = 0): Promise<void> {
  if (backend() === "supabase") {
    const { error } = await sbAdmin().from("chat_log").insert({
      user_id: ownerId(), persona, user_msg: String(userMsg).slice(0, 4000),
      reply: String(reply).slice(0, 8000), learned,
    });
    if (error) throw new Error(error.message);
    return;
  }
  await bossCli(["log-turn", "--persona", persona, "--user", String(userMsg), "--reply", String(reply)]);
}

export async function searchTranscripts(q: string, limit = 6): Promise<Turn[]> {
  const terms = q.toLowerCase().split(/\s+/).filter((t) => t.length > 3).slice(0, 5);
  if (!terms.length) return [];
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin()
      .rpc("search_transcripts", { q, max_rows: limit });
    if (!error && data) {
      const rows = data as unknown as { ts: string; persona: string; user_msg: string; reply: string }[];
      return rows.map((r) => ({ ts: r.ts, persona: r.persona, user_msg: r.user_msg, reply: r.reply }));
    }
    // fall back to ILIKE on the first term if the RPC is unavailable
    const { data: d2 } = await sbAdmin()
      .from("chat_log")
      .select("ts,persona,user_msg,reply")
      .eq("user_id", ownerId())
      .ilike("user_msg", `%${terms[0]}%`)
      .limit(limit);
    return (d2 ?? []).map((r) => ({ ts: r.ts, persona: r.persona, user_msg: r.user_msg, reply: r.reply }));
  }
  const out = await bossCli(["search", q]);
  try {
    const j = JSON.parse(out.slice(out.indexOf("[")));
    return j as Turn[];
  } catch {
    return [];
  }
}

// -------------------------------------------------------------------- plans --
export async function getPlan(kind: string): Promise<{ text: string; d: string } | null> {
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin()
      .from("plans")
      .select("text,d")
      .eq("user_id", ownerId())
      .eq("kind", kind)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return { text: data.text, d: data.d };
  }
  const j = await pythonState();
  const plans = py(j, "plans", {} as Record<string, { text: string; d: string }>);
  const got = plans?.[kind];
  return got ? { text: got.text ?? "", d: got.d ?? "" } : null;
}

export async function savePlan(kind: string, text: string): Promise<void> {
  if (backend() === "supabase") {
    const { error } = await sbAdmin().from("plans").insert({ user_id: ownerId(), kind, text });
    if (error) throw new Error(error.message);
    return;
  }
  await bossCli(["plan", kind, String(text)]);
}

// ------------------------------------------------------------ exams + study --
export async function listExams(): Promise<Exam[]> {
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin()
      .from("exam_subjects")
      .select("id,subject,exam_date,weight,confidence,status")
      .eq("user_id", ownerId())
      .order("exam_date", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: r.id, subject: r.subject, exam_date: r.exam_date ?? "",
      weight: r.weight ?? 1, confidence: r.confidence ?? 1, status: r.status ?? "active",
    }));
  }
  return [];
}

export async function saveExam(e: Partial<Exam>): Promise<void> {
  if (backend() === "supabase") {
    const row = {
      user_id: ownerId(),
      subject: e.subject ?? "",
      exam_date: e.exam_date || null,
      weight: e.weight ?? 1,
      confidence: e.confidence ?? 1,
      status: e.status ?? "active",
    };
    const { error } = e.id
      ? await sbAdmin().from("exam_subjects").update(row).eq("id", e.id)
      : await sbAdmin().from("exam_subjects").insert(row);
    if (error) throw new Error(error.message);
    return;
  }
}

export async function listStudy(days = 14): Promise<StudySession[]> {
  if (backend() === "supabase") {
    const start = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    const { data, error } = await sbAdmin()
      .from("study_sessions")
      .select("id,d,subject,topic,minutes,quality,type")
      .eq("user_id", ownerId())
      .gte("d", start)
      .order("d", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: r.id, d: r.d, subject: r.subject, topic: r.topic ?? "",
      minutes: r.minutes ?? 0, quality: r.quality ?? 0, type: r.type ?? "study",
    }));
  }
  return [];
}

export async function addStudy(s: Partial<StudySession>): Promise<void> {
  if (backend() === "supabase") {
    const { error } = await sbAdmin().from("study_sessions").insert({
      user_id: ownerId(),
      subject: s.subject ?? "",
      topic: s.topic ?? "",
      minutes: s.minutes ?? 0,
      quality: s.quality ?? 0,
      type: s.type ?? "study",
    });
    if (error) throw new Error(error.message);
    return;
  }
}

export async function listDistractions(days = 30): Promise<Distraction[]> {
  if (backend() === "supabase") {
    const start = new Date(Date.now() - days * 86400000).toISOString();
    const { data, error } = await sbAdmin()
      .from("distraction_log")
      .select("id,ts,source,minutes,context")
      .eq("user_id", ownerId())
      .gte("ts", start)
      .order("ts", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: r.id, ts: r.ts, source: r.source, minutes: r.minutes ?? 0, context: r.context ?? "",
    }));
  }
  return [];
}

export async function addDistraction(source: string, minutes: number, context = ""): Promise<void> {
  if (backend() === "supabase") {
    const { error } = await sbAdmin()
      .from("distraction_log")
      .insert({ user_id: ownerId(), source, minutes, context });
    if (error) throw new Error(error.message);
    return;
  }
}

// --------------------------------------------------------------- projects --
export async function listProjects(): Promise<ProjectRow[]> {
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin()
      .from("projects")
      .select("id,name,url,status,audience,summary,users,evidence,next_step")
      .eq("user_id", ownerId())
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: r.id, name: r.name, url: r.url ?? "", status: r.status ?? "explored",
      audience: r.audience ?? "", summary: r.summary ?? "", users: r.users ?? 0,
      evidence: r.evidence ?? "", next_step: r.next_step ?? "",
    }));
  }
  return [];
}

export async function saveProject(p: Partial<ProjectRow> & { id?: string }): Promise<void> {
  if (backend() === "supabase") {
    const row: Record<string, unknown> = {
      user_id: ownerId(),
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
      ? await sbAdmin().from("projects").update(row).eq("id", p.id)
      : await sbAdmin().from("projects").insert(row);
    if (error) throw new Error(error.message);
    return;
  }
}

// --------------------------------------------------------------- pipeline --
export async function pipelineStatus(): Promise<Record<string, { ok: boolean; at: string; note: string }>> {
  if (backend() === "supabase") {
    const { data, error } = await sbAdmin()
      .from("pipeline_state")
      .select("stage,ok,at,note")
      .eq("user_id", ownerId());
    if (error) throw new Error(error.message);
    const out: Record<string, { ok: boolean; at: string; note: string }> = {};
    for (const r of data ?? []) out[r.stage] = { ok: r.ok, at: String(r.at ?? ""), note: r.note ?? "" };
    return out;
  }
  const out = await bossCli(["state"]);
  try {
    const j = JSON.parse(out.slice(out.indexOf("{")));
    const src = j.pipeline?.stages ?? [];
    const out2: Record<string, { ok: boolean; at: string; note: string }> = {};
    for (const s of src) out2[s.key] = { ok: s.ok, at: s.at ?? "", note: s.note ?? "" };
    return out2;
  } catch {
    return {};
  }
}

export async function markStage(stage: string, ok: boolean, note = ""): Promise<void> {
  if (backend() === "supabase") {
    const { error } = await sbAdmin().from("pipeline_state").upsert(
      { user_id: ownerId(), stage, ok, at: new Date().toISOString(), note },
      { onConflict: "user_id,stage" },
    );
    if (error) throw new Error(error.message);
    return;
  }
}

// --------------------------------------------------------------- summary ---
export async function stateSnapshot() {
const [profile, memories, daily, turns, journal, exams, study, distractions, pipeline, projects] =
  await Promise.all([
    loadProfile(), listMemories(25), listDaily(35), listTurns(12), listJournal(3),
    listExams(), listStudy(14), listDistractions(30), pipelineStatus(), listProjects(),
  ]);

  const planned = daily.reduce((s, d) => s + d.planned, 0);
  const executed = daily.reduce((s, d) => s + d.executed, 0);
  const week = daily.slice(-7);
  const wPlanned = week.reduce((s, d) => s + d.planned, 0);
  const wExec = week.reduce((s, d) => s + d.executed, 0);
  const reps = await repsRange(7);

  // streak: consecutive "counting" days ending today or yesterday
  const byDay = new Map(daily.map((d) => [d.d, d]));
  let streak = 0;
  {
    let d = new Date();
    const key = (x: Date) => x.toISOString().slice(0, 10);
    const counts = (k: string) => {
      const r = byDay.get(k);
      return !!r && r.planned > 0 && r.executed / Math.max(r.planned, 1) >= 0.6;
    };
    if (!counts(key(d))) d.setDate(d.getDate() - 1);
    while (counts(key(d))) {
      streak += 1;
      d.setDate(d.getDate() - 1);
    }
  }

  const studyMinutes = study.reduce((s, x) => s + x.minutes, 0);
  const revenue = 0;

  return {
    kpi: {
      week_execution_pct: wPlanned ? Math.round((wExec / wPlanned) * 100) : 0,
      planned_blocks: wPlanned,
      executed_blocks: wExec,
      reps_by_track: reps,
      reps_total: Object.values(reps).reduce((a, b) => a + b, 0),
      revenue_total: revenue,
      streak,
    },
    profile,
    memories,
    turns,
    transcript_count: turns.length,
    daily,
    study,
    exams,
    distractions,
    journal,
    pipeline,
    projects,
    study_minutes_week: Math.round(studyMinutes / 60),
    distractions_week: distractions.length,
    one_problem: profile.one_problem || "",
    onboarded: ["true", true, "1"].includes(profile.onboarded as unknown as string),
  };
}
