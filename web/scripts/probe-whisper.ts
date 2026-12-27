/** Probe Groq Whisper with a real generated WAV. Run: npx tsx scripts/probe-whisper.ts */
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

// 1s of 440Hz sine, 16-bit PCM mono @16kHz — a valid WAV with no speech.
function makeWav(): Buffer {
  const rate = 16000, seconds = 1, n = rate * seconds;
  const data = Buffer.alloc(44 + n * 2);
  data.write("RIFF", 0); data.writeUInt32LE(36 + n * 2, 4); data.write("WAVE", 8);
  data.write("fmt ", 12); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22); data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write("data", 36); data.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 8000), 44 + i * 2);
  return data;
}

async function main() {
  const key = (process.env.GROQ_API_KEY ?? "").trim();
  if (!key) { console.log("Groq: no key"); return; }
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(makeWav())], { type: "audio/wav" }), "tone.wav");
  form.append("model", "whisper-large-v3-turbo");
  form.append("response_format", "json");
  const t0 = Date.now();
  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form,
    signal: AbortSignal.timeout(60000),
  });
  const ms = Date.now() - t0;
  const text = await res.text();
  if (!res.ok) console.log(`Groq Whisper: FAIL ${res.status} (${ms}ms) — ${text.slice(0, 200)}`);
  else console.log(`Groq Whisper: OK (${ms}ms) — ${text.slice(0, 120)}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
