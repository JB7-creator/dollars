/**
 * Deeper provider probe:
 *  - NVIDIA: GET /v1/models with the real key -> which model ids actually exist
 *  - Gemini: native v1beta generateContent with 60s timeout (distinguishes
 *    key problems from network blocks)
 * Never prints keys. Run: npx tsx scripts/check-models.ts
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

async function main() {
  const nvKey = process.env.NVIDIA_API_KEY?.trim();
  if (nvKey) {
    try {
      const res = await fetch("https://integrate.api.nvidia.com/v1/models", {
        headers: { Authorization: `Bearer ${nvKey}` },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) {
        console.log(`NVIDIA models list: HTTP ${res.status}`);
      } else {
        const json = (await res.json()) as { data?: { id: string }[] };
        const ids = (json.data ?? []).map((m) => m.id);
        console.log(`NVIDIA: ${ids.length} models available. nemotron/llama/qwen samples:`);
        const interesting = ids.filter((i) => /nemotron|qwen|deepseek|llama-3\.3/i.test(i)).slice(0, 20);
        for (const i of interesting) console.log("  " + i);
        if (!interesting.length) console.log("  (no nemotron/qwen/deepseek ids matched — first 15 follow)\n  " + ids.slice(0, 15).join("\n  "));
      }
    } catch (e) {
      console.log(`NVIDIA models list FAILED: ${(e as Error).message.slice(0, 120)}`);
    }
  } else {
    console.log("NVIDIA: no key set");
  }

  const gKey = process.env.GEMINI_API_KEY?.trim();
  const gModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
  if (gKey) {
    const t0 = Date.now();
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(gModel)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": gKey },
          body: JSON.stringify({ contents: [{ parts: [{ text: "Reply with exactly: OK" }] }] }),
          signal: AbortSignal.timeout(60000),
        },
      );
      const ms = Date.now() - t0;
      const body = (await res.json().catch(() => ({}))) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
        error?: { message?: string };
      };
      if (!res.ok) {
        console.log(`Gemini native: FAIL ${res.status} (${ms}ms) — ${(body.error?.message ?? "").slice(0, 200)}`);
      } else {
        const text = body.candidates?.[0]?.content?.parts?.[0]?.text?.trim().slice(0, 40) ?? "(empty)";
        console.log(`Gemini native: OK (${ms}ms, model=${gModel}, replied "${text}")`);
      }
    } catch (e) {
      const ms = Date.now() - t0;
      console.log(`Gemini native: FAILED after ${ms}ms — ${(e as Error).message.slice(0, 120)}`);
    }
  } else {
    console.log("Gemini: no key set");
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
