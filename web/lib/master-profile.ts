// ============================================================================
// THE MASTER PROFILE — the user's own words, verbatim, in the system prompt.
// This is the difference between a chatbot and a board that actually knows him.
// Kept as a raw text blob in profiles.master_profile, editable by him at any time.
// ============================================================================

export type MasterProfileFields = {
  name: string;
  age: string;
  place: string;
  identity: string;
  story: string;
  skills_now: string;
  skills_target: string;
  rolemodels: string;
  fear: string;
  why_goal: string;
  hours: string;
  one_problem: string;
  goal_12m: string;
  exam_note: string;
  phase: string;
  tone: string;
  master_profile: string;
};

/** The distilled operating context every advisor reads before it speaks. */
export function masterContext(f: Partial<MasterProfileFields>, projects: ProjectRow[] = []): string {
  const lines: string[] = [];
  lines.push("## WHO YOU ARE ADVISING (his own words — never contradict, never forget)");
  if (f.name) lines.push(`Name: ${f.name}. Address him by name, once, at the start.`);
  if (f.age) lines.push(`Age: ${f.age}`);
  if (f.place) lines.push(`Where: ${f.place}`);
  if (f.identity) lines.push(`Identity he is building: "I am someone who ${f.identity}"`);
  if (f.story) lines.push(`Story: ${f.story}`);
  if (f.skills_now) lines.push(`Skills today: ${f.skills_now}`);
  if (f.skills_target) lines.push(`Skills he is building: ${f.skills_target}`);
  if (f.rolemodels) lines.push(`Advisory roster he chose: ${f.rolemodels}`);
  if (f.fear) lines.push(`Named fear: ${f.fear}`);
  if (f.why_goal) lines.push(`The real why: ${f.why_goal}`);
  if (f.hours) lines.push(`Hours/week available: ${f.hours}`);
  if (f.goal_12m) lines.push(`12-month standard: ${f.goal_12m}`);
  if (f.one_problem) lines.push(`THE ONE PROBLEM right now: ${f.one_problem}`);
  if (f.phase) lines.push(`CURRENT LIFE PHASE: ${f.phase}`);
  if (f.exam_note) lines.push(`Academic / exam status: ${f.exam_note}`);
  if (f.tone) lines.push(`Tone he asked for: ${f.tone}`);
  // The master profile editor's text — his own words, verbatim. This field was
  // stored but never read before Stage 1 (defect: stored-but-unconsumed).
  if (f.master_profile?.trim()) {
    lines.push("## HIS MASTER PROFILE (his own words, verbatim — foundational, never recite it back)");
    lines.push(f.master_profile.trim().slice(0, 2400));
  }

  if (projects.length) {
    lines.push("## HIS PROJECTS (evidence, not intentions — do not treat explored as committed)");
    for (const p of projects) {
      lines.push(
        `- ${p.name} [${p.status.toUpperCase()}]${p.url ? ` — ${p.url}` : ""}` +
          `${p.users ? ` — ~${p.users} users` : ""}` +
          `${p.evidence ? ` — evidence: ${p.evidence}` : ""}` +
          `${p.next_step ? ` — next: ${p.next_step}` : ""}`,
      );
    }
  }

  lines.push(
    [
      "",
      "OPERATING RULES FROM HIS MASTER PROFILE:",
      "- Use this as foundational context, not a script to recite.",
      "- Does not have unlimited money, time or paid software. Assume free tiers only (CapCut Desktop Free, VS Code, Python, FFmpeg, Supabase/Groq/Gemini free tiers).",
      "- Already exists: MNUC Marketplace (~100 users), DeVote (hackathon MVP, Oct 30 2026),",
      "  Vector One (freelance brand), Rukwaro Autospares (social marketing), and a university",
      "  collaboration idea that is EXPLORED, not committed.",
      "- Current phase is POST-EXAM SKILL & INCOME SPRINT (10 hrs/day available): Video Editing (CapCut),",
      "  Python Automation, AI Training/Surveys cashflow bridge, and Content Creation.",
      "- Does NOT have a diagnosis of any condition and does not want one. Talk about attention,",
      "  environment, sleep, workload and task clarity instead.",
      "- Planning is a known substitution for execution. Ask for shipped proof (code, edits, posts, applications), not intentions.",
      "- When a goal is proposed, run feasibility against his real 10h/day schedule before agreeing.",
      "- When information is missing, ASK. When it changed, tell him to update the profile.",
    ].join("\n"),
  );
  return lines.join("\n");
}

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

/** The exact projects he told us about, seeded on first run. */
export const SEED_PROJECTS: ProjectRow[] = [
  {
    id: "seed-mnuc",
    name: "MNUC Marketplace",
    url: "https://mnuc-marketplacee.netlify.app",
    status: "active",
    audience: "Students at his university",
    summary:
      "Student marketplace replacing scattered WhatsApp buying/selling. Google sign-in, school-email " +
      "verification, Postgres via Supabase, RLS, listing moderation, KSh 30 infrastructure fee.",
    users: 100,
    evidence: "~100 users reported using it without problems",
    next_step: "Give students a reason to return; judge the AI-agent idea on demand evidence first",
  },
  {
    id: "seed-devote",
    name: "DeVote",
    url: "https://blockchainelectionsystem.netlify.app",
    status: "done",
    audience: "Young Eagles hackathon panel, Kenya",
    summary:
      "Decentralised blockchain voting MVP. Historical hackathon project (presented 30 Oct 2026) — " +
      "not an upcoming event.",
    users: 0,
    evidence: "Working MVP + 10-minute pitch delivered",
    next_step: "None — closed unless he chooses to open it again",
  },
  {
    id: "seed-vector-one",
    name: "Vector One",
    url: "https://bildadmwangiportfolio.netlify.app",
    status: "active",
    audience: "SMEs, shops, local organisations",
    summary:
      "Freelance/digital-solutions brand: websites, AI agents, automation, social media, graphics. " +
      "First task free to build trust. Known weakness: converting interested prospects into paying clients.",
    users: 0,
    evidence: "Cold outreach done, conversions not achieved yet",
    next_step: "One paid client, one priced offer, evidence of a repeatable pitch",
  },
  {
    id: "seed-rukwaro",
    name: "Rukwaro Autospares",
    url: "",
    status: "active",
    audience: "Nairobi online auto-spares buyers",
    summary:
      "Social media marketing and brand promotion. Speedometer logo kept, minimal red/white, clean " +
      "product imagery, no exaggerated claims, no generic AI-looking clutter.",
    users: 0,
    evidence: "Advertising, product presentation, social content done",
    next_step: "Turn ad-hoc posting into a structured customer-acquisition system with a tracked number",
  },
  {
    id: "seed-collab",
    name: "University collaboration platform",
    url: "",
    status: "explored",
    audience: "University students (then broader)",
    summary:
      "Knowledge/research sharing, team collaboration, assignment and project work, community knowledge.",
    users: 0,
    evidence: "Idea only",
    next_step: "Validate that it solves a distinct problem from MNUC Marketplace before any code",
  },
];

/** The raw master profile, as he wrote it. Stored verbatim, injected condensed. */
export const MASTER_PROFILE_HEADING =
  "This profile is the user's own words. It is foundational context: use it, update it when he " +
  "changes it, and never repeat it back as a script.";
