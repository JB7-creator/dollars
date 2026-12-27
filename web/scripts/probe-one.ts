/** Tiny one-call probe: npx tsx scripts/probe-one.ts <openai-compat-url> <model> <keyEnvName> */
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

const [url, model, keyEnv] = process.argv.slice(2);
const key = (process.env[keyEnv ?? ""] ?? "").trim();
if (!url || !model || !key) { console.error("usage: probe-one <url> <model> <KEY_ENV_NAME>"); process.exit(1); }

async function main() {
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Reply with exactly: OK" }],
        max_tokens: 5, temperature: 0,
      }),
      signal: AbortSignal.timeout(45000),
    });
    const ms = Date.now() - t0;
    const text = await res.text();
    if (!res.ok) console.log(`${model}: FAIL ${res.status} (${ms}ms) — ${text.slice(0, 160).replace(/\n/g, " ")}`);
    else {
      const json = JSON.parse(text) as { choices?: { message?: { content?: string } }[] };
      console.log(`${model}: OK (${ms}ms) replied "${json.choices?.[0]?.message?.content?.trim() ?? ""}"`);
    }
  } catch (e) {
    console.log(`${model}: FAILED (${Date.now() - t0}ms) — ${(e as Error).message.slice(0, 120)}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
