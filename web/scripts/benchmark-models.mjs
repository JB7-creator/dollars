import { readFileSync } from "node:fs";
for (const l of readFileSync(".env.local", "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim();
}

const MODELS = [
  ["openai/gpt-oss-20b", "low"],
  ["openai/gpt-oss-120b", "low"],
  ["qwen/qwen3.8-27b", undefined],
];

const PROMPT = `Billy is a Year 2.1 CS student in Kenya with six exams in November 2026 and he has missed
classes. His units: SCO 202 Event-Driven Programming, SCO 212 Probability and Statistics,
SMA 200 Calculus II, SCO 200 OOP II, SCO 206 Database Systems, SCO 208 OOA&D.
He has 5 executed blocks out of 6 planned this week and 1 rep logged. He asks:
"Be brutal. What happens if I don't read? And what do I do today?"

Answer in max 150 words. Start with "Billy," then get to the point. No pep talk.`;

for (const [model, effort] of MODELS) {
  const body = {
    model,
    messages: [
      { role: "system", content: "You are a brutally honest academic and business coach. Plain English. Short sentences. Cite only real things." },
      { role: "user", content: PROMPT },
    ],
    max_tokens: 700,
    temperature: 0.7,
  };
  if (effort) body.reasoning_effort = effort;
  const t = Date.now();
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify(body),
    });
    const j = await res.json();
    const text = j.choices?.[0]?.message?.content;
    console.log(`\n===== ${model} (${((Date.now() - t) / 1000).toFixed(1)}s, ${res.status}) =====`);
    console.log(text ? text.slice(0, 700) : JSON.stringify(j).slice(0, 250));
  } catch (e) {
    console.log(`\n===== ${model} ERROR =====`, e.message.slice(0, 200));
  }
}
