import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync } from "node:fs";
import path from "node:path";

const exec = promisify(execFile);

const AGENT_DIR = path.resolve(process.cwd(), "..", "boss-agent");
const PYTHON = path.join(AGENT_DIR, ".venv", "Scripts", "python.exe");

/** The Python brain only exists locally. On a serverless host it does not. */
export function pythonBrainAvailable(): boolean {
  return existsSync(PYTHON);
}

export function pythonBrainConfigError(): string {
  return (
    `The local Python brain is not present at this path:\n  ${PYTHON}\n\n` +
    `That is expected on Vercel/Netlify - the brain runs in TypeScript there instead.\n` +
    `So the app is missing its Supabase configuration. Set these in the host's\n` +
    `environment variables (all three, for THIS environment - Production, not just Development):\n\n` +
    `  NEXT_PUBLIC_SUPABASE_URL\n` +
    `  SUPABASE_SERVICE_ROLE_KEY   (Secret type)\n` +
    `  BOSS_USER_ID                (your auth.uid)\n\n` +
    `Then redeploy: env var changes apply only to NEW deployments.`
  );
}

/** Run the Python brain and return stdout. The Python side stays the single source of truth. */
export async function bossCli(args: string[], timeout = 240_000): Promise<string> {
  if (!pythonBrainAvailable()) throw new Error(pythonBrainConfigError());
  const { stdout } = await exec(PYTHON, ["cli.py", ...args], {
    cwd: AGENT_DIR,
    timeout,
    maxBuffer: 12 * 1024 * 1024,
    windowsHide: true,
  });
  return stdout;
}

/** `cli.py state` prints __BOSS_STATE__<json> */
export async function bossState() {
  const out = await bossCli(["state"]);
  const marker = out.indexOf("__BOSS_STATE__");
  if (marker === -1) throw new Error("state payload not found");
  return JSON.parse(out.slice(marker + "__BOSS_STATE__".length));
}

/** `cli.py ask-json` prints __BOSS_JSON__<json> */
export async function bossAsk(persona: string, text: string, context = "") {
  const out = await bossCli(["ask-json", persona, ...(context ? [text, "--context", context] : [text])]);
  const marker = out.indexOf("__BOSS_JSON__");
  if (marker === -1) throw new Error("answer payload not found");
  return JSON.parse(out.slice(marker + "__BOSS_JSON__".length));
}
