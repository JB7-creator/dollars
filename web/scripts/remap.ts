/**
 * ONE-SHOT remap: moves every row owned by the legacy UID to the target auth
 * user, and copies the profile fields across. UPDATE-ONLY: deletes nothing.
 *
 *   npx tsx scripts/remap.ts --to <new-auth-uid>
 *
 * Safety:
 *  - aborts if the target uid is not a real auth user
 *  - aborts if the target already owns rows that could conflict (fresh accounts own none)
 *  - leaves the legacy profile row in place (it is the backup)
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

for (const file of [".env.local", ".env"]) {
  const path = resolve(process.cwd(), file);
  if (!existsSync(path)) continue;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim();
  }
}

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
const LEGACY = process.env.BOSS_USER_ID?.trim() || "";
const TO = process.argv.includes("--to") ? process.argv[process.argv.indexOf("--to") + 1] : "";

if (!URL || !SERVICE || !LEGACY || !TO) {
  console.error("usage: npx tsx scripts/remap.ts --to <new-auth-uid>   (needs .env.local URL/service/BOSS_USER_ID)");
  process.exit(1);
}
if (LEGACY === TO) { console.error("legacy and target uid are identical — nothing to do"); process.exit(1); }

const db = createClient(URL, SERVICE, { auth: { persistSession: false } });

const TABLES = [
  "projects", "memories", "chat_log", "daily_blocks", "reps", "revenue",
  "journal", "plans", "study_sessions", "exam_subjects", "distraction_log",
  "pipeline_state", "schedule_blocks", "goals", "dev_tracks", "skills",
  "milestones", "tasks", "availability", "calendar_events", "thoughts",
  "evidence", "research_reports", "reviews", "behaviour_events",
  "assessments", "opportunities", "agent_meta", "provider_usage",
];

async function countRows(table: string, uid: string): Promise<number | null> {
  const { count, error } = await db
    .from(table).select("*", { count: "exact", head: true }).eq("user_id", uid);
  if (error) return null; // table missing or other error — reported by caller
  return count ?? 0;
}

async function main() {
  // 0. both uids must be real auth users
  const { data: users, error: uErr } = await db.auth.admin.listUsers({ perPage: 200 });
  if (uErr) { console.error("listUsers failed:", uErr.message); process.exit(1); }
  const byId = new Map(users.users.map((u) => [u.id, u]));
  if (!byId.has(TO)) {
    console.error(`ABORT: target ${TO} is not an existing auth user. Sign up first, then remap.`);
    process.exit(1);
  }
  if (!byId.has(LEGACY)) console.warn("note: legacy uid is not an auth user (orphan env uid) — continuing");

  // 1. conflict check — only tables where BOTH accounts own rows are a real
  // merge risk (unique constraints). Rows the target already owns with zero
  // legacy counterparts are rows a previous pass moved; resuming is safe.
  const conflicts: { table: string; legacy: number; target: number }[] = [];
  for (const t of TABLES) {
    const target = await countRows(t, TO);
    if (target === null) { console.error(`ABORT: cannot read table ${t} (missing table? run migrations first)`); process.exit(1); }
    const legacy = await countRows(t, LEGACY);
    if (legacy === null) { console.error(`ABORT: cannot read table ${t} (missing table? run migrations first)`); process.exit(1); }
    if (target > 0 && legacy > 0) conflicts.push({ table: t, legacy, target });
  }
  if (conflicts.length) {
    console.error("ABORT: both accounts own rows in these tables — refusing to merge:");
    for (const c of conflicts) console.error(`  ${c.table}: legacy=${c.legacy} target=${c.target}`);
    process.exit(1);
  }

  // 2. ensure a profile row exists for the target (signup trigger normally does this)
  const { error: insErr } = await db
    .from("profiles").upsert({ id: TO, name: "" }, { onConflict: "id", ignoreDuplicates: true });
  if (insErr) { console.error(`profile ensure failed: ${insErr.message}`); process.exit(1); }

  // 3. copy profile fields legacy -> target (user_id is generated; never touched)
  const { data: src, error: srcErr } = await db.from("profiles").select("*").eq("id", LEGACY).maybeSingle();
  if (srcErr || !src) { console.error(`legacy profile read failed: ${srcErr?.message ?? "no row"}`); process.exit(1); }
  const FIELDS = [
    "name", "age", "place", "hours", "story", "identity", "skills_now", "skills_target",
    "rolemodels", "fear", "why_goal", "goal_12m", "one_problem", "exam_note",
    "master_profile", "tone", "onboarded", "exam_dates", "avatar_url", "phase",
  ] as const;
  const patch: Record<string, unknown> = {};
  for (const f of FIELDS) if (src[f] !== null && src[f] !== undefined) patch[f] = src[f];
  const { error: profErr } = await db.from("profiles").update(patch).eq("id", TO);
  if (profErr) { console.error(`profile copy failed: ${profErr.message}`); process.exit(1); }
  console.log("profile fields copied");

  // 4. move every table, verifying each write
  let moved = 0;
  for (const t of TABLES) {
    const before = await countRows(t, LEGACY);
    if (before === null) { console.log(`  ${t}: MISSING TABLE — skipped (run migrations)`); continue; }
    if (before === 0) { console.log(`  ${t}: 0 rows`); continue; }
    const { error } = await db.from(t).update({ user_id: TO }).eq("user_id", LEGACY);
    if (error) { console.error(`  ${t}: UPDATE FAILED — ${error.message}`); process.exit(1); }
    const afterOld = await countRows(t, LEGACY);
    const afterNew = await countRows(t, TO);
    if (afterOld !== 0 || afterNew !== before) {
      console.error(`  ${t}: VERIFY FAILED (legacy left=${afterOld}, target=${afterNew}, expected ${before})`);
      process.exit(1);
    }
    console.log(`  ${t}: ${before} rows moved + verified`);
    moved += before;
  }

  console.log(`\nDone. ${moved} rows now belong to ${TO}.`);
  console.log("Legacy profile row left in place as backup (nothing was deleted).");
  console.log(`Update BOSS_USER_ID in web/.env.local to ${TO} so future seeds target this account.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
