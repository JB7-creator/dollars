import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const exec = promisify(execFile);

const AGENT_DIR = path.resolve(process.cwd(), "..", "boss-agent");
const PYTHON = path.join(AGENT_DIR, ".venv", "Scripts", "python.exe");

/** Run the Python brain and return stdout. The Python side stays the single source of truth. */
export async function bossCli(args: string[], timeout = 240_000): Promise<string> {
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
