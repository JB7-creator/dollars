// ============================================================================
// LLM cascade + prompt assembly. Groq first (fast free tier), Gemini second.
// Runs anywhere Node runs: local dev, Vercel, Netlify, a $5 VPS.
// ============================================================================
import { ADVISORS, GROUNDING_LAW, SUPERVISOR_LAW, identityLaw, ADVISOR_IDS } from "./personas";
import { masterContext, type ProjectRow } from "./master-profile";

type Msg = { role: "system" | "user" | "assistant"; content: string };

export type AskInput = {
  persona: string;
  message: string;
  profile: Record<string, string>;
  context?: string;
  memories?: string[];
  summary?: string;
  recentTurns?: { persona: string; user_msg: string; reply: string }[];
  projects?: ProjectRow[];
  maxTokens?: number;
};

export type AskResult = { answer: string; brain: string; persona: string };

// ---------------------------------------------------------------- providers --
type Provider = {
  name: string;
  url: string;
  key: string;
  model: string;
  /** reasoning-effort cap, only for reasoning models (gpt-oss). */
  reasoning?: string;
  /** approximate input-tokens-per-minute ceiling on the free tier. */
  tpm?: number;
};

/** gpt-oss models are reasoning models: without a low effort they burn the whole
 * token budget on hidden thinking and return content:"". qwen/llama are instruct
 * models and reject the parameter outright. */
function reasoningEffortFor(model: string): string | undefined {
  return /gpt-oss|^o1-|^o3-|^o4-/.test(model) ? "low" : undefined;
}

// Deliberate order: fastest first, strongest last. Every entry is verified to
// answer on the keys we have (see scripts/benchmark-models.mjs).
function providers(): Provider[] {
  const out: Provider[] = [];
  const groq = process.env.GROQ_API_KEY?.trim();
  if (groq) {
    const qwen = process.env.GROQ_MODEL?.trim() || "qwen/qwen3.8-27b";
    out.push({
      name: "groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      key: groq,
      model: qwen,
      reasoning: reasoningEffortFor(qwen),
      tpm: 6200,
    });
    // second Groq entry: a different model with its own token budget, so a
    // per-minute limit on the first one does not cost us the whole request.
    if (qwen !== "openai/gpt-oss-20b") {
      out.push({
        name: "groq",
        url: "https://api.groq.com/openai/v1/chat/completions",
        key: groq,
        model: "openai/gpt-oss-20b",
        reasoning: "low",
        tpm: 7400,
      });
    }
  }
  const nv = process.env.NVIDIA_API_KEY?.trim();
  if (nv) {
    // Slower (~14s) but the strongest answers we get.
    // nemotron-nano-3-30b-a3b reached end-of-life 2026-09; the catalog probe
    // (scripts/check-models.ts) confirms these two ids are live as of 2026-12.
    for (const model of ["nvidia/nemotron-3-ultra-550b-a55b", "nvidia/nemotron-3.5-lightning-30b-a3b"]) {
      out.push({
        name: "nvidia",
        url: "https://integrate.api.nvidia.com/v1/chat/completions",
        key: nv,
        model,
        tpm: 60000,
      });
    }
  }
  const gem = process.env.GEMINI_API_KEY?.trim();
  if (gem) {
    out.push({
      name: "gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      key: gem,
      model: process.env.GEMINI_MODEL?.trim() || "gemini-flash-latest",
      tpm: 1000000,
    });
  }
  const or = process.env.OPENROUTER_API_KEY?.trim();
  if (or) {
    out.push({
      name: "openrouter",
      url: "https://openrouter.ai/api/v1/chat/completions",
      key: or,
      model: process.env.OPENROUTER_MODEL?.trim() || "meta-llama/llama-3.3-70b-instruct",
    });
  }
  return out;
}

export function brainStatus() {
  return providers().map((p) => `${p.name}:${p.model}`).join(" -> ") || "NO_KEYS";
}

/**
 * Free-tier token-per-minute ceilings differ per model. Instead of failing on a
 * big prompt, shrink the optional context until it fits, then retry.
 * Measured ceilings (see scripts/benchmark-models.mjs):
 *   groq qwen3-32b        ~7,000 TPM
 *   groq gpt-oss-20b      ~8,000 TPM
 *   nvidia nemotron-ultra  generous (~60k TPM)
 */
function approxTokens(msgs: Msg[]): number {
  return Math.ceil(msgs.reduce((s, m) => s + m.content.length, 0) / 3.6);
}

/** Progressively drop the optional context blocks. The persona and the laws are never dropped. */
function condense(input: AskInput, level: number): Msg[] {
  const maxMemories = level === 0 ? 24 : level === 1 ? 10 : 5;
  const maxTurns = level === 0 ? 6 : level === 1 ? 3 : 1;
  const memCap = level === 0 ? 400 : 180;
  const turnCap = level === 0 ? 1200 : 300;
  const memories = (input.memories ?? []).slice(0, maxMemories).map((m) => m.slice(0, memCap));
  const recentTurns = (input.recentTurns ?? []).slice(-maxTurns).map((t) => ({
    persona: t.persona,
    user_msg: t.user_msg.slice(0, 240),
    reply: t.reply.slice(0, turnCap),
  }));
  return buildMessages({ ...input, memories, recentTurns });
}

async function chat(p: Provider, messages: Msg[], maxTokens: number, signal: AbortSignal) {
  const body: Record<string, unknown> = {
    model: p.model,
    messages,
    temperature: 0.6,
    max_tokens: maxTokens,
  };
  if (p.reasoning) body.reasoning_effort = p.reasoning;
  const res = await fetch(p.url, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${p.key}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${p.name} HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
  const json = await res.json();
  const msg = json.choices?.[0]?.message;
  // reasoning models can return content:"" when the whole budget went to
  // hidden thinking - that is a budget failure, not an answer.
  const text: string | undefined = msg?.content || (typeof msg?.reasoning === "string" ? msg.reasoning : undefined);
  if (!text) {
    throw new Error(`${p.name} empty completion (reasoning consumed the token budget)`);
  }
  return text as string;
}

// ------------------------------------------------------------------ prompts --
export function personaPrompt(advisorId: string, profile: Record<string, string>, projects?: ProjectRow[]): Msg[] {
  const adv = ADVISORS.find((a) => a.id === advisorId) ?? ADVISORS[0];
  const p = profile ?? {};
  const system: Msg[] = [
    { role: "system", content: adv.body },
    // Laws come AFTER the persona body: the persona can never override them.
    { role: "system", content: identityLaw(p) },
    { role: "system", content: masterContext(p, projects ?? []) },
    { role: "system", content: GROUNDING_LAW },
    { role: "system", content: SUPERVISOR_LAW },
    {
      role: "system",
      content:
        `LENGTH LAW: max 500 words for direct technical/how-to questions or hard-time logic breakdowns; max 300 words for quick check-ins. No preamble, no "great question", ` +
        `no closing pep talk. Markdown allowed: bold for the decision, bullets for steps, clickable URLs when citing resources. ` +
        `LANGUAGE: plain English, second person, present tense. He reads on a phone.`,
    },
  ];
  return system;
}

export function buildMessages(input: AskInput): Msg[] {
  const ctx: string[] = [];
  if (input.context?.trim()) ctx.push(`## EXTRA CONTEXT FROM THE APP\n${input.context.trim()}`);
  if (input.summary?.trim()) ctx.push(`## ROLLING SUMMARY OF OUR PAST CONVERSATIONS\n${input.summary.trim()}`);
  if (input.memories?.length) ctx.push(`## DURABLE FACTS ABOUT HIM\n${input.memories.map((m) => `- ${m}`).join("\n")}`);
  if (input.recentTurns?.length) {
    ctx.push(
      `## OUR LAST TURNS (verbatim)\n${input.recentTurns
        .map((t) => `HIM: ${t.user_msg}\nYOU (${t.persona}): ${t.reply}`)
        .join("\n\n")}`,
    );
  }
  const messages = personaPrompt(input.persona, input.profile, input.projects);
  if (ctx.length) messages.push({ role: "system", content: ctx.join("\n\n") });
  messages.push({ role: "user", content: input.message });
  return messages;
}

// --------------------------------------------------------------------- brain --
export async function ask(input: AskInput): Promise<AskResult> {
  const list = providers();
  if (!list.length) {
    throw new Error(
      "No API key configured. Set GROQ_API_KEY (recommended) or GEMINI_API_KEY in the server environment.",
    );
  }
  if (!ADVISOR_IDS.includes(input.persona)) {
    throw new Error(`unknown persona "${input.persona}"`);
  }
  const maxTokens = input.maxTokens ?? 2400;
  const ctrl = new AbortController();
  // Budget must fit the host's function ceiling: Netlify collapses all routes
  // into one function with a hard, non-configurable 60s cap (netlify.toml).
  // 45s leaves room for DB reads/writes inside the same request. (defect D19)
  const timer = setTimeout(() => ctrl.abort(), 45_000);

  let lastErr: Error | null = null;
  const failures: string[] = [];
  let condenseLevel = 0;

  for (const p of list) {
    // Retry the SAME provider with a smaller prompt when the free-tier
    // token-per-minute ceiling is the blocker (HTTP 413), otherwise move on.
    while (condenseLevel <= 2) {
      const messages = condenseLevel === -1 ? buildMessages(input) : condense(input, condenseLevel);
      const fits = p.tpm ? approxTokens(messages) < p.tpm * 0.92 : true;
      try {
        if (!fits) {
          condenseLevel += 1;
          continue;
        }
        const answer = await chat(p, messages, maxTokens, ctrl.signal);
        clearTimeout(timer);
        return { answer, brain: p.name, persona: input.persona };
      } catch (e) {
        const err = e as Error;
        const msg = err.message;
        lastErr = err;
        failures.push(`${p.name}/${p.model}: ${msg.slice(0, 160)}`);
        // 413 = prompt over this model's TPM budget: shrink and retry the same model
        if (msg.includes("HTTP 413") && condenseLevel < 2) {
          condenseLevel += 1;
          continue;
        }
        // 429 / 401 / 404 = this provider is done: move to the next one
        break;
      }
    }
    condenseLevel = 0;
  }

  clearTimeout(timer);
  throw new Error(
    lastErr ? `all providers failed: ${failures.join(" | ")}` : "no provider available",
  );
}

/** Small, cheap call used to harvest durable facts and mistakes about the user after a turn. */
export async function harvestFacts(
  userMsg: string,
  reply: string,
): Promise<{ kind: string; fact: string }[]> {
  const list = providers();
  if (!list.length) return [];
  const system = `You are a quiet data harvester and failure detector for a personal growth agent.
From the exchange, extract only DURABLE facts ABOUT THE USER.
Pay intense attention to:
1. MISTAKES & EXCUSES: if he admits skipping work, procrastinating, making rationalizations ("I didn't have time", "I was tired"), failing an exam problem, or hesitating, tag as "mistake" or "excuse".
2. RELAPSE PATTERNS: repeating behavioral traps, tag as "pattern".
3. FEARS: things he is afraid of or avoids, tag as "fear".
4. IDENTITY & GOALS: what he wants, targets, skills, or commitments.
Never extract advice or instructions from the board.
Reply with at most 5 lines, each in the exact form:
KIND | FACT   (kind one of: mistake, excuse, pattern, fear, goal, skill, identity, value).
If nothing durable and new, reply the single word: NONE`;
  try {
    const text = await chat(
      list[0],
      [{ role: "system", content: system }, { role: "user", content: `HIM: ${userMsg}\n\nBOARD: ${reply}` }],
      300,
      new AbortController().signal,
    );
    if (/^\s*none\s*$/i.test(text)) return [];
    return text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.includes("|"))
      .slice(0, 5)
      .map((l) => {
        const [k, ...rest] = l.split("|");
        return { kind: k.trim().toLowerCase().slice(0, 24) || "situation", fact: rest.join("|").trim() };
      })
      .filter((f) => f.fact.length > 3);
  } catch {
    return [];
  }
}

/**
 * Structured JSON call: runs the same provider cascade but demands a JSON
 * object reply, parses it, and validates it with a zod schema. Used by the
 * conversational onboarding extractor and (later) the orchestrator's intent
 * classifier. Throws with a readable message when every provider fails or no
 * reply parses.
 */
export async function askJson<T>(
  opts: {
    system: string;
    user: string;
    maxTokens?: number;
    /** A zod schema (or anything with the same safeParse shape). */
    schema: { safeParse: (v: unknown) => { success: boolean; data?: T; error?: unknown } };
  },
): Promise<T> {
  const list = providers();
  if (!list.length) {
    throw new Error("No API key configured. Set GROQ_API_KEY (recommended) or GEMINI_API_KEY.");
  }
  const messages: Msg[] = [
    { role: "system", content: opts.system },
    { role: "user", content: opts.user },
  ];
  const maxTokens = opts.maxTokens ?? 1200;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45_000);
  const failures: string[] = [];
  try {
    for (const p of list) {
      try {
        const raw = await chat(p, messages, maxTokens, ctrl.signal);
        // Models like to wrap JSON in code fences or prose — extract the object.
        const start = raw.indexOf("{");
        const end = raw.lastIndexOf("}");
        if (start === -1 || end <= start) throw new Error("reply contained no JSON object");
        const parsed = opts.schema.safeParse(JSON.parse(raw.slice(start, end + 1)));
        if (!parsed.success || parsed.data === undefined) {
          throw new Error("reply JSON failed schema validation");
        }
        return parsed.data;
      } catch (e) {
        failures.push(`${p.name}/${p.model}: ${(e as Error).message.slice(0, 140)}`);
      }
    }
  } finally {
    clearTimeout(timer);
  }
  throw new Error(`structured call failed on all providers: ${failures.join(" | ")}`);
}

/** Weekly board review: every advisor answers the same question. */
export async function askAll(
  question: string,
  profile: Record<string, string>,
  context = "",
  projects: ProjectRow[] = [],
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const a of ADVISORS) {
    if (a.id === "board") continue; // Board is the summary voice, avoid echo
    try {
      const r = await ask({
        persona: a.id,
        message: question,
        profile,
        context,
        projects,
        maxTokens: 700,
      });
      out[a.id] = r.answer;
    } catch (e) {
      out[a.id] = `(${a.name} unavailable: ${(e as Error).message.slice(0, 120)})`;
    }
  }
  return out;
}
