/**
 * One-shot seed: pushes the master profile + the real projects into Supabase.
 *
 *   cd web
 *   npm run seed            # requires BOSS_USER_ID + SUPABASE_SERVICE_ROLE_KEY
 *
 * Re-runnable: everything is an upsert on conflict of the natural key.
 */
import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const UID = process.env.BOSS_USER_ID?.trim();

if (!URL || !SERVICE || !UID) {
  console.error(
    "Missing env. Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and BOSS_USER_ID.\n" +
      "BOSS_USER_ID = Supabase Dashboard -> Authentication -> Users -> User UID.",
  );
  process.exit(1);
}

const db = createClient(URL, SERVICE, { auth: { persistSession: false } });

const PROFILE = {
  id: UID,
  name: "Billy",
  age: "20",
  place: "Kenya — Computer Science, university Year 2.1",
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
    "AI engineering depth (linear algebra, calculus, probability, ML, deep learning, LLMs, " +
    "agents, training/eval/deployment), software engineering, business, marketing, sales, " +
    "investing, communication, leadership",
  rolemodels:
    "Alex Hormozi, Codie Sanchez, Leila Hormozi, Warren Buffett, Andrej Karpathy",
  fear:
    "Being overwhelmed when presenting; losing the thread with an audience watching; " +
    "planning becoming a substitute for doing the work",
  why_goal:
    "Refuses the default path of degree-then-job. Wants to be exceptionally capable, build real " +
    "technology and eventually lead meaningful ventures.",
  hours: "25",
  goal_12m:
    "Working proficiency in ML fundamentals with 3 shipped AI projects and a public artifact for " +
    "each; MNUC past 1,000 users or a clear decision to kill it; first steady freelancing " +
    "revenue from Vector One",
  one_problem:
    "Getting MNUC Marketplace from 100 to 1,000 users by giving students a real reason to return",
  exam_note: "Not set — update on the Study page when dates are known",
  tone: "brutal",
  onboarded: true,
};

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
  const { error: pErr } = await db.from("profiles").upsert(PROFILE, { onConflict: "id" });
  if (pErr) throw new Error(`profiles: ${pErr.message}`);
  console.log(`profile upserted for ${UID}`);

  for (const p of PROJECTS) {
    const { error } = await db
      .from("projects")
      .upsert({ ...p, user_id: UID }, { onConflict: "user_id,name" });
    if (error) throw new Error(`projects/${p.name}: ${error.message}`);
  }
  console.log(`${PROJECTS.length} projects upserted`);

  // avoid duplicate memory rows: skip if the same text is already stored
  const { data: existing } = await db
    .from("memories")
    .select("text")
    .eq("user_id", UID)
    .eq("active", true);
  const have = new Set((existing ?? []).map((r) => String(r.text)));
  const rows = MEMORIES.filter(([, t]) => !have.has(t)).map(([kind, text]) => ({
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
