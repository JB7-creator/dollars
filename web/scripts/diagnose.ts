/**
 * Read-only diagnostic: auth users + row counts per table for the legacy UID.
 * Masks emails. Never prints keys. Run: npx tsx scripts/diagnose.ts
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
const LEGACY = (process.env.BOSS_USER_ID?.trim() || "").trim();
if (!URL || !SERVICE) { console.error("missing URL/SERVICE"); process.exit(1); }

const mask = (e: string | null | undefined) =>
  e ? e.replace(/^(.).*(@.*)$/, "$1***$2") : "(no email)";

const db = createClient(URL, SERVICE, { auth: { persistSession: false } });

async function main() {
  // 1. auth users
  const { data: users, error: uErr } = await db.auth.admin.listUsers({ perPage: 50 });
  if (uErr) { console.error("listUsers failed:", uErr.message); process.exit(1); }
  console.log(`== auth.users: ${users.users.length} user(s) ==`);
  for (const u of users.users) {
    console.log(`  ${u.id}  email=${mask(u.email)}  created=${u.created_at}  last_sign_in=${u.last_sign_in_at ?? "never"}`);
  }

  // 2. does BOSS_USER_ID (legacy) belong to a real auth user?
  const legacyIsAuth = users.users.some((u) => u.id === LEGACY);
  console.log(`\nBOSS_USER_ID (legacy) ${LEGACY}`);
  console.log(`  present in auth.users: ${legacyIsAuth ? "YES" : "no"}`);

  // 3. row counts per table for the legacy uid
  const TABLES: [string, "user_id" | "id"][] = [
    ["profiles", "id"], ["projects", "user_id"], ["memories", "user_id"],
    ["chat_log", "user_id"], ["daily_blocks", "user_id"], ["reps", "user_id"],
    ["revenue", "user_id"], ["journal", "user_id"], ["plans", "user_id"],
    ["study_sessions", "user_id"], ["exam_subjects", "user_id"],
    ["distraction_log", "user_id"], ["pipeline_state", "user_id"],
    ["schedule_blocks", "user_id"], ["goals", "user_id"], ["dev_tracks", "user_id"],
    ["skills", "user_id"], ["milestones", "user_id"], ["tasks", "user_id"],
    ["availability", "user_id"], ["calendar_events", "user_id"], ["thoughts", "user_id"],
    ["evidence", "user_id"], ["research_reports", "user_id"], ["reviews", "user_id"],
    ["behaviour_events", "user_id"], ["assessments", "user_id"],
    ["opportunities", "user_id"], ["agent_meta", "user_id"], ["provider_usage", "user_id"],
  ];
  console.log("\n== rows owned by the legacy uid (table: count | missing table if errored) ==");
  let total = 0;
  for (const [t, col] of TABLES) {
    const q = db.from(t).select("*", { count: "exact", head: true });
    const { count, error } = await (col === "id" ? q.eq("id", LEGACY) : q.eq("user_id", LEGACY));
    if (error) { console.log(`  ${t}: ERROR ${error.message}`); continue; }
    total += count ?? 0;
    if (count) console.log(`  ${t}: ${count}`);
  }
  console.log(`  TOTAL rows under legacy uid: ${total}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
