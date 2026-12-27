import { ADVISORS as personaAdvisors } from "./personas";

export type Kpi = {
  week_execution_pct: number;
  planned_blocks: number;
  executed_blocks: number;
  today_planned: number;
  today_executed: number;
  reps_by_track: Record<string, number>;
  reps_total: number;
  revenue_week: number;
  revenue_total: number;
  streak: number;
};

export type PipelineStage = {
  key: string;
  label: string;
  ok: boolean;
  at: string;
  note: string;
  desc: string;
};

export type Memory = { id: number | string; created: string; kind: string; text: string };
export type Turn = { ts: string; persona: string; user_msg: string; reply: string };
export type DailyRow = { d: string; planned: number; executed: number; hours: number; note: string };
export type Exam = { id: string; subject: string; exam_date: string; weight: number; confidence: number; status: string };
export type StudySession = { id: string; d: string; subject: string; topic: string; minutes: number; quality: number; type: string };
export type Distraction = { id: string; ts: string; source: string; minutes: number; context: string };

export type ProjectRow = {
  id: string;
  name: string;
  url: string;
  status: string;
  audience: string;
  summary: string;
  users: number;
  evidence: string;
  next_step: string;
};

export type PlanEntry = { text: string; d: string };

export type BossState = {
  today: string;
  week_start: string;
  kpi: Kpi;
  pipeline: {
    stages?: PipelineStage[];
    health?: Record<string, { ok: boolean; at: string; err?: string }>;
    reps_today?: Record<string, number>;
    last_sync?: string;
  } | Record<string, { ok: boolean; at: string; note: string }>;
  profile: Record<string, string>;
  memories: Memory[];
  turns: Turn[];
  transcript_count: number;
  one_problem: string;
  plans: {
    morning: PlanEntry | null;
    evening: PlanEntry | null;
    week: PlanEntry | null;
  };
  journal: { d: string; text: string }[];
  daily: DailyRow[];
  study: StudySession[];
  exams: Exam[];
  distractions: Distraction[];
  pipeline_state?: Record<string, { ok: boolean; at: string; note: string }>;
  study_minutes_week?: number;
  distractions_week?: number;
  projects?: ProjectRow[];
  onboarded?: boolean;
};

// Single advisor registry: the UI view of the one source of truth in
// lib/personas.ts (fixes the divergent-dual-registry defect D26).
export type AdvisorUi = { id: string; name: string; sub: string; tone: string };
export const ADVISORS: readonly AdvisorUi[] = personaAdvisors.map((a) => ({
  id: a.id, name: a.name, sub: a.sub, tone: a.tone,
}));

export const TRACKS = ["design", "pitch", "code", "content", "exposure"] as const;
