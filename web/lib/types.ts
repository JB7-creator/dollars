export type Kpi = {
  week_execution_pct: number;
  planned_blocks: number;
  executed_blocks: number;
  reps_by_track: Record<string, number>;
  reps_total: number;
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

export type BossState = {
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
  morning_plan?: string;
  evening_card?: string;
  health?: Record<string, { ok: boolean; at: string; err?: string }>;
  chat_summary?: string;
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

export const ADVISORS = [
  { id: "board", name: "Board of Directors", sub: "Chief of Staff & Council", tone: "gold" },
  { id: "drill", name: "DRILL", sub: "Alex Hormozi & Leila", tone: "gold" },
  { id: "scaler", name: "SCALER", sub: "The Shovel Seller & Sanchez", tone: "gold" },
  { id: "strategist", name: "STRATEGIST", sub: "Steve Jobs & Speed Engine", tone: "deepblue" },
  { id: "engineer", name: "ENGINEER", sub: "Andrej Karpathy", tone: "green" },
  { id: "mirror", name: "MIRROR", sub: "Brutal Truth & Fear Killer", tone: "red" },
  { id: "cultivator", name: "CULTIVATOR", sub: "Future-Self & Master Pitcher", tone: "deepblue" },
] as const;

export const TRACKS = ["design", "pitch", "code", "content", "exposure"] as const;
