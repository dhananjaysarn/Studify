// One command: `npm run dev` -> installs everything, sets up the database, starts backend + frontend.
import { spawn, spawnSync } from "node:child_process";
import net from "node:net";
import { existsSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const backend = join(root, "backend");
const frontend = join(root, "frontend");
const win = process.platform === "win32";
const npm = win ? "npm.cmd" : "npm";
const venv = join(root, ".venv");
const venvPython = join(venv, win ? "Scripts" : "bin", win ? "python.exe" : "python");

const say = (m) => console.log(`\n\x1b[36m[studify]\x1b[0m ${m}`);
const die = (m) => { console.error(`\n\x1b[31m[studify] ${m}\x1b[0m`); process.exit(1); };
const run = (cmd, args, cwd, env = {}) =>
  spawnSync(cmd, args, { cwd, stdio: "inherit", shell: win && cmd === npm, env: { ...process.env, ...env } }).status === 0;

// 1. Python
if (!existsSync(venvPython)) {
  const candidates = win ? [["py", ["-3"]], ["python", []]] : [["python3", []], ["python", []]];
  const found = candidates.find(([c, a]) => spawnSync(c, [...a, "--version"], { stdio: "ignore" }).status === 0);
  if (!found) die("Python 3 is not installed. Install it from python.org, then run again.");
  say("Creating Python environment (first run only)...");
  if (!run(found[0], [...found[1], "-m", "venv", venv], root)) die("Could not create the Python environment.");
}
const req = join(backend, "requirements.txt");
const stamp = join(venv, ".installed");
const stale = !existsSync(stamp) || readFileSync(stamp, "utf8") !== readFileSync(req, "utf8");
if (stale) {
  say("Installing backend packages...");
  if (!run(venvPython, ["-m", "pip", "install", "-q", "-r", req], backend)) die("Backend install failed.");
  writeFileSync(stamp, readFileSync(req, "utf8"));
}

// 2. Config (.env is created once; edit backend/.env to add your Gemini key)
if (!existsSync(join(backend, ".env"))) copyFileSync(join(backend, ".env.example"), join(backend, ".env"));

// 3. Database + demo account
say("Preparing database...");
if (!run(venvPython, ["manage.py", "migrate", "--noinput", "-v", "0"], backend)) die("Database setup failed.");
run(venvPython, ["manage.py", "seed_demo_student"], backend);

// 4. Frontend packages
if (!existsSync(join(frontend, "node_modules"))) {
  say("Installing frontend packages (first run only)...");
  if (!run(npm, ["install", "--no-audit", "--no-fund"], frontend)) die("Frontend install failed.");
}

// 4b. MongoDB: use backend/.env MONGODB_URI, else a local mongod if one is running
const envText = readFileSync(join(backend, ".env"), "utf8");
const hasMongoUri = /^MONGODB_URI=\S+/m.test(envText);
const localMongo = hasMongoUri ? false : await new Promise((ok) => {
  const s = net.connect(27017, "127.0.0.1");
  s.setTimeout(800);
  s.on("connect", () => { s.destroy(); ok(true); });
  s.on("error", () => ok(false));
  s.on("timeout", () => { s.destroy(); ok(false); });
});
const backendEnv = localMongo ? { MONGODB_URI: "mongodb://127.0.0.1:27017" } : {};
const aiKey = /^GEMINI_API_KEY=\S+/m.test(envText);
say(aiKey ? "AI: Gemini key found in backend/.env" : "AI: no GEMINI_API_KEY, using the free fallback (add a free key from https://aistudio.google.com/apikey for best answers). Test it: npm run doctor:ai");
say(hasMongoUri ? "Storage: MongoDB (from backend/.env)" : localMongo ? "Storage: local MongoDB found on port 27017" : "Storage: SQLite file (add MONGODB_URI to backend/.env to use MongoDB)");

// 5. Start both
const children = [];
const start = (cmd, args, cwd, env = {}) => {
  const c = spawn(cmd, args, { cwd, stdio: "inherit", shell: win && cmd === npm, env: { ...process.env, ...env } });
  c.on("exit", (code) => { if (code) { children.forEach((x) => x.kill()); process.exit(code); } });
  children.push(c);
};
start(venvPython, ["manage.py", "runserver", "127.0.0.1:8000"], backend, backendEnv);
start(npm, ["run", "dev", "--", "--host", "127.0.0.1", "--strictPort"], frontend, { VITE_API_URL: "/api/v1" });
process.on("SIGINT", () => { children.forEach((c) => c.kill()); process.exit(0); });

setTimeout(() => console.log(`
\x1b[32m=====================================================
  Studify is running
  Open:   http://localhost:5173
  Login:  demo@studify.app / StudifyDemo2026!
  API:    http://localhost:8000/api/v1/health/
  Stop:   Ctrl + C
=====================================================\x1b[0m`), 6000);
