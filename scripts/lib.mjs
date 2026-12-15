// Shared helpers for the npm scripts (cross-platform: Windows, macOS, Linux).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const backend = join(root, "backend");
export const frontend = join(root, "frontend");
export const win = process.platform === "win32";
export const npm = win ? "npm.cmd" : "npm";

export const c = {
  ok: (s) => `\x1b[32m${s}\x1b[0m`, warn: (s) => `\x1b[33m${s}\x1b[0m`, bad: (s) => `\x1b[31m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`, bold: (s) => `\x1b[1m${s}\x1b[0m`, cyan: (s) => `\x1b[36m${s}\x1b[0m`,
};

/** The Python that has Studify's packages: STUDIFY_PYTHON, then ./.venv, then whatever python is on PATH. */
export function findPython() {
  if (process.env.STUDIFY_PYTHON) return { cmd: process.env.STUDIFY_PYTHON, args: [] };
  const venv = join(root, ".venv", win ? "Scripts" : "bin", win ? "python.exe" : "python");
  if (existsSync(venv)) return { cmd: venv, args: [] };
  const candidates = win ? [["py", ["-3"]], ["python", []]] : [["python3", []], ["python", []]];
  for (const [cmd, args] of candidates) if (spawnSync(cmd, [...args, "--version"], { stdio: "ignore" }).status === 0) return { cmd, args };
  return null;
}

export function run(cmd, args, { cwd = root, env = {}, quiet = false, input } = {}) {
  const started = Date.now();
  const r = spawnSync(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: quiet ? "pipe" : "inherit", shell: win && (cmd === npm || cmd === "npx.cmd"), encoding: "utf8", input });
  return { ok: r.status === 0, code: r.status ?? 1, ms: Date.now() - started, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

export const git = (...args) => run("git", args, { quiet: true });

export function readEnvFile(path = join(backend, ".env")) {
  const env = {};
  if (!existsSync(path)) return env;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}
