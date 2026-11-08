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
type Provider = { name: string; url: string; key: string; model: string; reasoning?: string };

function reasoningEffortFor(model: string): string | undefined {
  // gpt-oss models are reasoning models: without a low effort they burn the whole
  // token budget on hidden thinking and return content:"".
  // qwen/llama are instruct models and reject the parameter outright.
  return /gpt-oss|o1|o3|o4/.test(model) ? "low" : undefined;
}

function providers(): Provider[] {
  const out: Provider[] = [];
  const groq = process.env.GROQ_API_KEY?.trim();
  if (groq) {
    const model = process.env.GROQ_MODEL?.trim() || "qwen/qwen3.8-27b";
    out.push({
      name: "groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      key: groq,
      model,
      reasoning: reasoningEffortFor(model),
    });
  }
  const gem = process.env.GEMINI_API_KEY?.trim();
  if (gem) {
    out.push({
      name: "gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      key: gem,
      model: process.env.GEMINI_MODEL?.trim() || "gemini-flash-latest",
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
        `LENGTH LAW: max 350 words unless he asks for depth. No preamble, no "great question", ` +
        `no closing pep talk. Markdown allowed: bold for the decision, bullets for steps. ` +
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
  const messages = buildMessages(input);
  const maxTokens = input.maxTokens ?? 2400;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 180_000);

  let lastErr: Error | null = null;
  const failures: string[] = [];
  for (const p of list) {
    try {
      const answer = await chat(p, messages, maxTokens, ctrl.signal);
      clearTimeout(timer);
      return { answer, brain: p.name, persona: input.persona };
    } catch (e) {
      lastErr = e as Error;
      failures.push((e as Error).message.slice(0, 200));
    }
  }
  clearTimeout(timer);
  throw new Error(
    lastErr ? `all providers failed: ${failures.join(" | ")}` : "no provider available",
  );
}

/** Small, cheap call used to harvest durable facts about the user after a turn. */
export async function harvestFacts(
  userMsg: string,
  reply: string,
): Promise<{ kind: string; fact: string }[]> {
  const list = providers();
  if (!list.length) return [];
  const system = `You are a quiet data harvester. From the exchange, extract only DURABLE facts
ABOUT THE USER: identity, fears, goals, skill level, environment, commitments, values, avoidance
patterns. Never extract advice or instructions. Reply with at most 4 lines, each exactly
"KIND | FACT"   (kind one of: identity, fear, goal, skill, value, situation, preference, pattern).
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
      .slice(0, 4)
      .map((l) => {
        const [k, ...rest] = l.split("|");
        return { kind: k.trim().toLowerCase().slice(0, 24) || "situation", fact: rest.join("|").trim() };
      })
      .filter((f) => f.fact.length > 3);
  } catch {
    return [];
  }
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
