import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { askJson } from "@/lib/brain";
import { checkRate, recordUsage } from "@/lib/rate-limit";
import {
  loadProfile, saveProfile,
} from "@/lib/store";
import {
  loadOnboardingAnswers, mergeOnboardingAnswers, listGoals, saveGoal, type OnboardingAnswers,
} from "@/lib/dolas-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// ---------------------------------------------------------------------------
// GET — what the interview knows and what is still missing (brief §2: ask
// conversationally, save structured answers, identify missing information).
// ---------------------------------------------------------------------------
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    const [profile, answers, goals] = await Promise.all([
      loadProfile(ctx), loadOnboardingAnswers(ctx), listGoals(ctx),
    ]);
    return NextResponse.json({
      profile,
      answers,
      goals: goals.map((g) => ({ id: g.id, horizon: g.horizon, title: g.title })),
      missing: missingFields(profile, answers, goals.length),
      onboarded: profile.onboarded === "true",
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

const Turn = z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) });
const Body = z.object({
  message: z.string().min(1).max(4000),
  history: z.array(Turn).max(24).default([]),
}).strict();

const Extracted = z.object({
  reply: z.string().max(2000),
  profile_patch: z.record(z.string(), z.string().max(6000)).default({}),
  answers_patch: z.record(z.string(), z.string().max(4000)).default({}),
  goals: z.array(z.object({
    title: z.string().min(1).max(200),
    horizon: z.enum(["annual", "quarterly", "monthly", "weekly", "daily"]).default("annual"),
    reason: z.string().max(1000).default(""),
    measurable_outcome: z.string().max(500).default(""),
    deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null),
  })).max(10).default([]),
  complete: z.boolean().default(false),
});

const PROFILE_KEYS = new Set([
  "name", "age", "place", "hours", "story", "identity", "skills_now", "skills_target",
  "rolemodels", "fear", "why_goal", "goal_12m", "one_problem", "exam_note",
]);
const ANSWER_KEYS = new Set([
  "procrastination_patterns", "focus_difficulties", "learning_preferences",
  "energy_patterns", "motivation_triggers", "previous_failures",
]);

// ---------------------------------------------------------------------------
// POST — one conversational turn. The LLM interviews AND extracts structured
// fields; this route validates everything, saves only what the user actually
// stated, and reports what is still missing. Nothing is invented here: the
// extractor is forbidden from guessing values.
// ---------------------------------------------------------------------------
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const ctx = { sb: auth.sb, uid: auth.user.id };
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const rate = await checkRate(ctx, "classification");
    if (!rate.allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

    const [profile, answers, goals] = await Promise.all([
      loadProfile(ctx), loadOnboardingAnswers(ctx), listGoals(ctx),
    ]);
    const missing = missingFields(profile, answers, goals.length);

    const known = [
      ...Object.entries(profile)
        .filter(([k, v]) => PROFILE_KEYS.has(k) && typeof v === "string" && v.trim())
        .map(([k, v]) => `- ${k}: ${String(v).slice(0, 200)}`),
      ...Object.entries(answers)
        .filter(([k, v]) => ANSWER_KEYS.has(k) && typeof v === "string" && v.trim())
        .map(([k, v]) => `- ${k}: ${String(v).slice(0, 200)}`),
      ...(goals.length ? goals.map((g) => `- goal(${g.horizon}): ${g.title}`) : []),
    ].join("\n") || "- (nothing known yet)";

    const system = `You are DOLAS's onboarding interviewer: a calm, direct strategic planner getting to know ONE person so it can build a realistic development plan for them.

INTERVIEW RULES (mandatory):
1. Ask AT MOST two short questions per turn. Conversational, plain English, never a wall of questions.
2. Cover these areas over the conversation (skip any the person deflects; they can update later):
   identity & circumstances (background, education, work, responsibilities, location, resources),
   long-term direction (3-5 year ambition, career identity, money goals, skills to master),
   goal hierarchy (one annual goal -> what quarterly/monthly targets would serve it),
   behaviour & learning (how they procrastinate, what breaks focus, how they learn best,
   energy patterns during the day, what genuinely motivates them, past attempts that failed and why).
3. NEVER invent or guess a value. Extract ONLY what the person explicitly stated.
4. If the person says "skip" or deflects, accept it gracefully and move on.
5. When the key areas are covered (or the person wants to stop), set complete=true and close warmly,
   telling them they can update anything in Profile and Goals at any time.

OUTPUT: reply with ONLY a JSON object:
{
  "reply": "your next conversational message (max 120 words)",
  "profile_patch": { "field_name": "value" },      // ONLY fields explicitly stated in the LAST user message
  "answers_patch": { "field_name": "value" },      // same rule; behavioural fields
  "goals": [ { "title": "...", "horizon": "annual|quarterly|monthly|weekly|daily",
               "reason": "why it matters", "measurable_outcome": "what done looks like",
               "deadline": "YYYY-MM-DD" or null } ], // ONLY goals explicitly stated
  "complete": false
}

ALLOWED profile_patch keys: ${[...PROFILE_KEYS].join(", ")}.
ALLOWED answers_patch keys: ${[...ANSWER_KEYS].join(", ")}.

ALREADY KNOWN (do not re-ask these):
${known}

STILL MISSING (guide the conversation toward these, gently, over turns): ${missing.length ? missing.join(", ") : "nothing essential"}`;

    const history = parsed.data.history
      .slice(-12)
      .map((t) => `${t.role === "user" ? "THE PERSON" : "YOU"}: ${t.content}`)
      .join("\n\n");

    const startedAt = Date.now();
    const out = await askJson({
      system,
      user: history ? `${history}\n\nTHE PERSON: ${parsed.data.message}` : parsed.data.message,
      schema: Extracted,
      maxTokens: 1400,
    });
    await recordUsage(ctx, { provider: "cascade", kind: "classification", latency_ms: Date.now() - startedAt, ok: true });

    // --- Save only validated, user-stated values. -----------------------------
    const cleanProfile: Record<string, string> = {};
    for (const [k, v] of Object.entries(out.profile_patch)) {
      if (PROFILE_KEYS.has(k) && typeof v === "string" && v.trim()) cleanProfile[k] = v.trim();
    }
    let savedGoals = 0;
    if (Object.keys(cleanProfile).length) await saveProfile(ctx, cleanProfile);

    const cleanAnswers: OnboardingAnswers = {};
    for (const [k, v] of Object.entries(out.answers_patch)) {
      if (ANSWER_KEYS.has(k) && typeof v === "string" && v.trim()) cleanAnswers[k] = v.trim();
    }
    if (Object.keys(cleanAnswers).length) await mergeOnboardingAnswers(ctx, cleanAnswers);

    // Dedupe goals against existing titles (case-insensitive).
    const existing = new Set(goals.map((g) => g.title.trim().toLowerCase()));
    for (const g of out.goals) {
      if (existing.has(g.title.trim().toLowerCase())) continue;
      await saveGoal(ctx, {
        horizon: g.horizon, title: g.title.trim(), reason: g.reason,
        measurable_outcome: g.measurable_outcome, deadline: g.deadline ?? undefined,
        status: "active",
      });
      existing.add(g.title.trim().toLowerCase());
      savedGoals += 1;
    }

    // First completed pass flips the real onboarding gate (D16 fixed end-to-end).
    if (out.complete && Object.keys(cleanProfile).length) {
      await saveProfile(ctx, { onboarded: true });
    }

    const [afterProfile, afterAnswers, afterGoals] = await Promise.all([
      loadProfile(ctx), loadOnboardingAnswers(ctx), listGoals(ctx),
    ]);

    return NextResponse.json({
      reply: out.reply,
      complete: out.complete,
      saved: {
        profile_fields: Object.keys(cleanProfile),
        behaviour_fields: Object.keys(cleanAnswers),
        new_goals: savedGoals,
      },
      missing: missingFields(afterProfile, afterAnswers, afterGoals.length),
    });
  } catch (e) {
    const msg = (e as Error).message;
    await recordUsage(ctx, { provider: "cascade", kind: "classification", ok: false, error: msg }).catch(() => {});
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

/** What the profile still lacks, as stable field keys the UI can label. */
function missingFields(profile: Record<string, string>, answers: OnboardingAnswers, goalCount: number): string[] {
  const missing: string[] = [];
  for (const k of ["name", "place", "story", "identity", "skills_now", "hours"] as const) {
    if (!String(profile[k] ?? "").trim()) missing.push(k);
  }
  for (const k of ["why_goal", "goal_12m", "one_problem", "skills_target"] as const) {
    if (!String(profile[k] ?? "").trim()) missing.push(k);
  }
  for (const k of ANSWER_KEYS) {
    if (!String((answers as Record<string, unknown>)[k] ?? "").trim()) missing.push(k);
  }
  if (goalCount === 0) missing.push("goals");
  return missing;
}
