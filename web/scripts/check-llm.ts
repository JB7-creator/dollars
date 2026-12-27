/**
 * One tiny real call per LLM provider to verify the keys in .env.local work.
 * Never prints keys. Run: npx tsx scripts/check-llm.ts
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

for (const file of [".env.local", ".env"]) {
  const path = resolve(process.cwd(), file);
  if (!existsSync(path)) continue;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].trim();
  }
}

async function openaiCompatible(name: string, url: string, key: string | undefined, model: string) {
  if (!key) return `${name}: NO KEY in .env.local`;
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Reply with exactly: OK" }],
        max_tokens: 5,
        temperature: 0,
      }),
      signal: AbortSignal.timeout(30000),
    });
    const ms = Date.now() - t0;
    if (!res.ok) {
      const body = (await res.text()).slice(0, 200).replace(/\n/g, " ");
      return `${name}: FAIL ${res.status} — ${body}`;
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content?.trim().slice(0, 40) ?? "(empty)";
    return `${name}: OK (${ms}ms, model=${model}, replied "${content}")`;
  } catch (e) {
    return `${name}: FAIL ${(e as Error).message.slice(0, 120)}`;
  }
}

async function main() {
  console.log("Verifying LLM keys with one real minimal call each…\n");
  const results = await Promise.all([
    openaiCompatible("Groq  ", "https://api.groq.com/openai/v1/chat/completions",
      process.env.GROQ_API_KEY?.trim(), process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile"),
    openaiCompatible("NVIDIA", "https://integrate.api.nvidia.com/v1/chat/completions",
      process.env.NVIDIA_API_KEY?.trim(), "nvidia/nemotron-nano-3-30b-a3b"),
    openaiCompatible("Gemini", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      process.env.GEMINI_API_KEY?.trim(), process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash"),
  ]);
  for (const r of results) console.log("  " + r);
  const anyOk = results.some((r) => r.includes(": OK"));
  console.log(anyOk ? "\nAt least one provider works — the cascade can answer." : "\nNO provider works — chat/board will fail.");
}

main().catch((e) => { console.error(e); process.exit(1); });
