// `npm run check`       everything (backend tests, types, unit tests, build)      ~3 min
// `npm run check:fast`  quick safety net (migrations, AI + team tests, types, unit tests)  ~1 min
// `npm run test:e2e`    real-browser tests (needs: pip install -r e2e/requirements.txt && playwright install chromium)
import { backend, c, findPython, frontend, npm, root, run } from "./lib.mjs";

const flag = (f) => process.argv.includes(f);
const py = findPython();
if (!py) { console.error(c.bad("Python 3 not found.")); process.exit(1); }
const manage = (...a) => ({ cmd: py.cmd, args: [...py.args, "manage.py", ...a], cwd: backend });
const steps = [];
if (!flag("--e2e-only")) {
  steps.push(["Database migrations are in sync", manage("makemigrations", "--check", "--dry-run")]);
  steps.push([flag("--fast") ? "Backend tests (ai, teamwork, accounts)" : "Backend tests (all)", manage("test", ...(flag("--fast") ? ["ai", "teamwork", "accounts"] : []))]);
  steps.push(["Frontend type check", { cmd: "npx", args: ["tsc", "-b"], cwd: frontend }]);
  steps.push(["Frontend unit tests", { cmd: npm, args: ["test"], cwd: frontend }]);
  if (!flag("--fast")) steps.push(["Frontend production build", { cmd: npm, args: ["run", "build"], cwd: frontend }]);
}
if (flag("--e2e") || flag("--e2e-only")) steps.push(["Browser tests (e2e)", { cmd: py.cmd, args: [...py.args, "-m", "pytest", "e2e", "-q"], cwd: root, env: { E2E_BACKEND_PYTHON: py.cmd } }]);

const results = [];
for (const [name, s] of steps) {
  console.log(c.cyan(`\n> ${name}`));
  const r = run(s.cmd === "npx" && process.platform === "win32" ? "npx.cmd" : s.cmd, s.args, { cwd: s.cwd, env: s.env });
  results.push([name, r.ok, r.ms]);
  if (!r.ok) break;
}
console.log(c.bold("\nSummary"));
for (const [name, ok, ms] of results) console.log(`  ${ok ? c.ok("PASS") : c.bad("FAIL")}  ${name} ${c.dim(`(${(ms / 1000).toFixed(0)}s)`)}`);
const failed = results.some(([, ok]) => !ok);
console.log(failed ? c.bad("\nFix the failing step above, then run again.\n") : c.ok("\nAll checks passed.\n"));
process.exit(failed ? 1 : 0);
