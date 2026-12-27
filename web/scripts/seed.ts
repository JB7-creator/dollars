/**
 * One-shot seed: pushes the master profile + the real projects into Supabase.
 *
 *   cd web
 *   npm run seed            # requires BOSS_USER_ID + SUPABASE_SERVICE_ROLE_KEY
 *
 * Re-runnable: everything is an upsert on conflict of the natural key.
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

// Load .env.local / .env ourselves so `npm run seed` needs no extra deps or flags.
for (const file of [".env.local", ".env"]) {
  const path = resolve(process.cwd(), file);
  if (!existsSync(path)) continue;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim();
  }
}

const argv = process.argv.slice(2);
const flag = (name: string) => {
  const i = argv.indexOf(`--${name}`);
  return i !== -1 ? argv[i + 1] : undefined;
};

const URL =
  flag("url") ||
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
  "";
const SERVICE =
  flag("service-key") ||
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  "";
let UID = flag("uid") || process.env.BOSS_USER_ID?.trim() || "";

if (!URL || !SERVICE || !UID) {
  console.error(
    "\nMissing env. Three ways to give them:\n\n" +
      "  1. Fill them into web/.env.local:\n" +
      "       NEXT_PUBLIC_SUPABASE_URL=https://cxhprqxeagyohooiilfc.supabase.co\n" +
      "       SUPABASE_SERVICE_ROLE_KEY=<service_role key>\n" +
      "       BOSS_USER_ID=<User UID>\n\n" +
      "  2. Or run with flags:\n" +
      "       npm run seed -- --uid <UUID> --service-key <KEY>\n\n" +
      "  3. Where to find them:\n" +
      "       URL + service_role key -> Supabase -> Project Settings -> API\n" +
      "       BOSS_USER_ID          -> Supabase -> Authentication -> Users -> click your\n" +
      "                              user -> User UID (a uuid like a1b2c3d4-...)\n",
  );
  process.exit(1);
}

const db = createClient(URL, SERVICE, { auth: { persistSession: false } });

/** Resolve the seed target to a REAL auth user. If BOSS_USER_ID is not an auth
 * user (stale env var), fall back to the single existing auth user rather than
 * seeding rows nobody can ever see. */
async function resolveUid(): Promise<string> {
  const { data, error } = await db.auth.admin.listUsers({ perPage: 200 });
  if (error) throw new Error(`cannot list auth users: ${error.message}`);
  const users = data.users;
  if (users.some((u) => u.id === UID)) return UID;
  const mask = (e: string | null | undefined) => (e ? e.replace(/^(.).*(@.*)$/, "$1***$2") : "(no email)");
  if (users.length === 1) {
    console.warn(`warning: BOSS_USER_ID ${UID} is not an auth user — seeding the one existing account instead:`);
    console.warn(`  ${users[0].id}  ${mask(users[0].email)}`);
    return users[0].id;
  }
  console.error(
    `\nBOSS_USER_ID ${UID} is not an auth user, and there are ${users.length} accounts. ` +
      "Pick the right one:\n" +
      users.map((u) => `  ${u.id}  ${mask(u.email)}`).join("\n") +
      "\nthen run: npm run seed -- --uid <UUID>\n",
  );
  process.exit(1);
}

const PROFILE = {
  id: UID,
  name: "Billy",
  age: "20",
  place: "Kenya — Mama Ngina University College, Computer Science Year 2.1",
  identity:
    "an exceptional AI / technology engineer who also understands business, who executes " +
    "consistently instead of staying trapped in planning",
  story:
    "CS student in Kenya, Year 2.1. Built MNUC Marketplace (~100 students), a blockchain-voting " +
    "MVP (DeVote) for the Young Eagles hackathon, and Vector One, a freelance digital-solutions " +
    "brand. Left an auto-spares job to focus on university and a technical future. Needs income " +
    "without parental support.",
  skills_now:
    "Java + OOP, data structures and algorithms, databases, HTML/CSS, Tailwind, Git/GitHub, " +
    "Supabase/Postgres, Netlify deploys, basic AI-agent concepts, Linux terminal basics",
  skills_target:
    "Video Editing (CapCut Desktop, pacing, retention), Python Automation & AI Engineering " +
    "(FFmpeg, Playwright, FastAPI, LLMs), AI Training/RLHF Cashflow Bridge (Alignerr, CrowdGen, " +
    "OneForma, TELUS), Content Creation & Distribution, Sales/Offers",
  rolemodels:
    "Hayden Hillier-Smith, Paddy Galloway, Andrej Karpathy, Corey Schafer, ArjanCodes, " +
    "Alex Hormozi, Leila Hormozi, Codie Sanchez, Dan Koe, Warren Buffett",
  fear:
    "Being overwhelmed when presenting; feeling behind at 20 with no money; " +
    "planning becoming a substitute for doing the work",
  why_goal:
    "Escape trading time to disrespectful employers who treat workers harshly. Build rare, " +
    "stackable skills that generate independent income and keep him in the top 1%.",
  hours: "70",
  goal_12m:
    "Consistent independent monthly income from stacked skills (Video Editing + Python automation + " +
    "AI training bridge + Vector One clients), 3 shipped Python/AI tools with GitHub & content proof, " +
    "and an active personal content channel driving inbound opportunities.",
  one_problem:
    "Execute 10 hours/day post-exam sprint: ship daily proof in Python, CapCut Video Editing, AI Training/Outreach cashflow, and Content Creation.",
  exam_note:
    "Year 2.1 exams COMPLETED (Dec 2026). Now in full Post-Exam Skill & Cashflow Sprint.",
  phase: "skill_sprint",
  tone: "brutal",
  onboarded: true,
};

// Six exam units. confidence is his honest self-rating (1..5) and drives the allocation:
// hours per unit = weight x (5 - confidence), so the weak AND heavy units get the most time.
const EXAMS: { subject: string; weight: number; confidence: number }[] = [
  { subject: "SCO 206 Database Systems", weight: 3, confidence: 2 },
  { subject: "SCO 208 OOA&D", weight: 3, confidence: 2 },
  { subject: "SCO 200 OOP II", weight: 3, confidence: 3 },
  { subject: "SCO 202 Event-Driven Programming", weight: 3, confidence: 2 },
  { subject: "SCO 212 Probability and Statistics", weight: 5, confidence: 1 },
  { subject: "SMA 200 Calculus II", weight: 5, confidence: 1 },
];

const CURRICULUM: [string, string][] = [
  ["goal", "Score 70+ in ALL SIX units at Mama Ngina University College, November 2026 — SCO 202, SCO 212, SMA 200, SCO 200, SCO 206, SCO 208"],
  ["goal", "The one problem right now is the exam catch-up. Every other project is paused until the exams are done."],
  ["pattern", "Missed classes for all six units — no assumption of lecture mastery is allowed"],
  ["situation", "Six exams in November 2026; venue is not part of the required information"],
  ["preference", "Learning sequence that works: Foundation -> Definitions -> Explanation -> Worked Examples -> Practical Application -> Practice Questions -> Active Recall -> Exam Assessment -> Revision"],
  ["preference", "Programming units require coding and explanation; mathematics requires independent step-by-step calculation; DB requires SQL and normalisation; OOA&D requires UML construction, not just reading"],
  ["value", "Do not claim he understands a topic until he demonstrates it independently"],
];

const PROJECTS = [
  {
    name: "MNUC Marketplace",
    url: "https://mnuc-marketplacee.netlify.app",
    status: "active",
    audience: "Students at his university",
    summary:
      "Student marketplace replacing scattered WhatsApp buying/selling. Google sign-in, " +
      "school-email verification, Supabase Postgres + RLS, listing moderation, KSh 30 fee.",
    users: 100,
    evidence: "~100 users reported using it without problems",
    next_step:
      "Judge the AI-agent (internships/opportunities feed) idea on evidence of demand before building",
  },
  {
    name: "DeVote",
    url: "https://blockchainelectionsystem.netlify.app",
    status: "done",
    audience: "Young Eagles hackathon panel",
    summary: "Decentralised blockchain voting MVP, presented 30 Oct 2026. Historical project.",
    users: 0,
    evidence: "Working MVP + 10-minute pitch",
    next_step: "Closed unless he chooses to reopen",
  },
  {
    name: "Vector One",
    url: "https://bildadmwangiportfolio.netlify.app",
    status: "active",
    audience: "SMEs, shops, local organisations",
    summary:
      "Freelance digital-solutions brand: websites, AI agents, automation, social, graphics.",
    users: 0,
    evidence: "Cold outreach done; no paying conversions yet",
    next_step: "One paid client from one priced offer, with the pitch recorded as a repeatable script",
  },
  {
    name: "Rukwaro Autospares",
    url: "",
    status: "active",
    audience: "Nairobi online auto-spares buyers",
    summary:
      "Social media marketing and brand promotion. Speedometer logo preserved, minimal " +
      "red/white, clean product imagery, no exaggerated claims.",
    users: 0,
    evidence: "Advertising, product presentation and social content produced",
    next_step: "Turn ad-hoc posting into a tracked customer-acquisition system with one number",
  },
  {
    name: "University collaboration platform",
    url: "",
    status: "explored",
    audience: "University students, then broader",
    summary: "Knowledge/research sharing, collaboration, team project work, community knowledge.",
    users: 0,
    evidence: "Idea only",
    next_step: "Validate it solves a distinct problem from MNUC Marketplace before any code",
  },
];

const MEMORIES: [string, string][] = [
  ["identity", "Billy: CS student in Kenya, Year 2.1, building himself into an AI engineer who also understands business"],
  ["goal", "Become an exceptional AI engineer (DeepMind/Google calibre) AND a technology founder, over a 5-10 year horizon"],
  ["goal", "12-month: ML working proficiency with 3 shipped AI projects, MNUC at 1,000+ users, first Vector One revenue"],
  ["goal", "The one problem right now: MNUC Marketplace 100 -> 1,000 users by giving students a reason to return"],
  ["skill", "Java and OOP, DSA, databases, HTML/CSS, Tailwind, Git, Supabase/Postgres, Netlify, basic AI-agent concepts"],
  ["situation", "Needs income while studying without parental support; explored freelancing, websites, marketing, automation"],
  ["situation", "Existing projects: MNUC Marketplace (~100 users), DeVote (hackathon MVP), Vector One, Rukwaro Autospares"],
  ["pattern", "Plans extensively, executes inconsistently — planning is a known substitute for doing"],
  ["pattern", "Attention splits across too many ambitions; needs the board to pick what runs now"],
  ["fear", "Presentation anxiety: overwhelmed, loses the thread when an audience watches"],
  ["fear", "Does not want to be someone who only knows how to use AI tools or copy tutorial code"],
  ["value", "Prefers direct, practical mentoring; rejects empty motivation, fake progress and agreements just to please"],
  ["preference", "Learns best from fundamentals, worked examples, mnemonics, diagrams, exercises, exam-style questions"],
  ["preference", "No ADHD or clinical diagnosis and does not want one — talk attention/sleep/clarity instead"],
];

async function main() {
  UID = await resolveUid();
  PROFILE.id = UID;
  const { error: pErr } = await db.from("profiles").upsert(PROFILE, { onConflict: "id" });
  if (pErr) throw new Error(`profiles: ${pErr.message}`);
  console.log(`profile upserted for ${UID}`);

  // DOLAS development tracks (migration 0005). The planner and goal hierarchy
  // link every task to one of these. Users can edit or remove them in the app.
  const TRACKS = [
    { slug: "academic", name: "Academic Development", long_term_objective: "70+ in every unit; degree classification protected", time_budget_hours_week: 14, priority: 1, is_default: true },
    { slug: "ai-ml", name: "Technical & AI/ML Engineering", long_term_objective: "Working ML proficiency, proven by shipped public tools", time_budget_hours_week: 21, priority: 1, is_default: true },
    { slug: "business", name: "Entrepreneurship & Business", long_term_objective: "Independent income from products and client work", time_budget_hours_week: 14, priority: 2, is_default: true },
    { slug: "effectiveness", name: "Personal Effectiveness", long_term_objective: "Consistent execution, focus, and energy management", time_budget_hours_week: 7, priority: 2, is_default: true },
    { slug: "visibility", name: "Content & Professional Visibility", long_term_objective: "A public body of work that pulls opportunities inbound", time_budget_hours_week: 7, priority: 3, is_default: true },
  ];
  for (const t of TRACKS) {
    const { error } = await db
      .from("dev_tracks")
      .upsert({ ...t, user_id: UID, status: "active" }, { onConflict: "user_id,slug" });
    if (error) throw new Error(`dev_tracks/${t.slug}: ${error.message}`);
  }
  console.log(`${TRACKS.length} development tracks upserted`);

  for (const p of PROJECTS) {
    const { error } = await db
      .from("projects")
      .upsert({ ...p, user_id: UID }, { onConflict: "user_id,name" });
    if (error) throw new Error(`projects/${p.name}: ${error.message}`);
  }
  console.log(`${PROJECTS.length} projects upserted`);

  for (const e of EXAMS) {
    // the (user_id, subject) unique constraint may not exist on an older table,
    // so do the upsert by hand instead of relying on onConflict.
    const { data: found } = await db
      .from("exam_subjects")
      .select("id")
      .eq("user_id", UID)
      .eq("subject", e.subject)
      .maybeSingle();
    const row = { ...e, user_id: UID, status: "planned" };
    const res = found
      ? await db.from("exam_subjects").update(row).eq("id", found.id)
      : await db.from("exam_subjects").insert(row);
    if (res.error) throw new Error(`exam/${e.subject}: ${res.error.message}`);
  }
  console.log(`${EXAMS.length} exam units upserted`);

  // avoid duplicate memory rows: skip if the same text is already stored
  const { data: existing } = await db
    .from("memories")
    .select("text")
    .eq("user_id", UID)
    .eq("active", true);
  const have = new Set((existing ?? []).map((r) => String(r.text)));
  const rows = MEMORIES.concat(CURRICULUM).filter(([, t]) => !have.has(t)).map(([kind, text]) => ({
    user_id: UID, kind, text,
  }));
  if (rows.length) {
    const { error } = await db.from("memories").insert(rows);
    if (error) throw new Error(`memories: ${error.message}`);
  }
  console.log(`${rows.length} memories inserted (${have.size} already present)`);

  console.log("\nDone. Next: set the projects you are actually running on the Board page,");
  console.log("and update the profile at /profile whenever something changes.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
