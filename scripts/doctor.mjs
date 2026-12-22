// `npm run doctor`  : finds setup problems and says how to fix each one.   `npm run doctor -- --ai` also tests the AI for real.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { backend, c, findPython, frontend, git, readEnvFile, root, run } from "./lib.mjs";

const rows = [];
const add = (level, name, fix = "") => { rows.push(level); console.log(`${{ ok: c.ok("  OK  "), warn: c.warn(" WARN "), bad: c.bad(" FAIL ") }[level]} ${name}${fix ? c.dim(`\n         -> ${fix}`) : ""}`); };

console.log(c.bold("\nStudify doctor\n"));
const major = Number(process.versions.node.split(".")[0]);
major >= 20 ? add("ok", `Node ${process.versions.node}`) : add("bad", `Node ${process.versions.node} is too old`, "Install Node 20 or newer from nodejs.org");

const py = findPython();
if (!py) add("bad", "Python 3 not found", "Install Python 3.10+ from python.org (tick 'Add to PATH')");
else {
  const v = run(py.cmd, [...py.args, "--version"], { quiet: true }).out.trim();
  const [maj, min] = (v.match(/(\d+)\.(\d+)/) ?? []).slice(1).map(Number);
  maj === 3 && min >= 10 ? add("ok", v) : add("bad", `${v} is too old`, "Install Python 3.10 or newer");
  const django = run(py.cmd, [...py.args, "-c", "import django, rest_framework, google.genai"], { quiet: true });
  django.ok ? add("ok", "Backend packages installed") : add("warn", "Backend packages missing", "Run: npm run dev   (installs everything the first time)");
}
existsSync(join(frontend, "node_modules")) ? add("ok", "Frontend packages installed") : add("warn", "Frontend packages missing", "Run: npm run dev   (or: cd frontend && npm install)");

const envPath = join(backend, ".env");
if (!existsSync(envPath)) add("warn", "backend/.env not created yet", "Run: npm run dev  (creates it from .env.example), then edit it");
const env = readEnvFile();
if (existsSync(envPath)) {
  const prod = String(env.DJANGO_DEBUG).toLowerCase() === "false";
  /replace-with/.test(env.DJANGO_SECRET_KEY ?? "") && prod ? add("bad", "DJANGO_SECRET_KEY is the placeholder in production mode", "Use a long random value (Render generates one for you)") : add("ok", "Django secret key");
}

// AI
console.log(c.dim("\n  AI"));
if (env.GEMINI_API_KEY) add("ok", "GEMINI_API_KEY is set");
else add("warn", "No GEMINI_API_KEY: AI uses the free shared fallback (slower, weaker)", "Free key in 1 minute: https://aistudio.google.com/apikey  -> put it in backend/.env");
const retired = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash", "gemini-1.5-pro", "gemini-2.5-pro"];
if (env.AI_MODEL && retired.includes(env.AI_MODEL)) add("warn", `AI_MODEL=${env.AI_MODEL} was retired by Google`, "Set AI_MODEL=gemini-3.5-flash-lite");
else add("ok", `AI model: ${env.AI_MODEL || "gemini-3.5-flash-lite (default)"}`);
if (process.argv.includes("--ai") && py) {
  console.log(c.dim("\n  Live AI test (one tiny request per provider)...\n"));
  run(py.cmd, [...py.args, "manage.py", "check_ai"], { cwd: backend });
}
if (process.argv.includes("--live") && py) {
  console.log(c.dim("\n  Live data test (jobs, internships, courses)...\n"));
  run(py.cmd, [...py.args, "manage.py", "check_live"], { cwd: backend });
}

// login + storage
console.log(c.dim("\n  Login and storage"));
env.SUPABASE_URL ? add("ok", "Supabase configured (Google/GitHub login possible)") : add("warn", "SUPABASE_URL not set: only email login works", "See docs/SOCIAL_LOGIN_SETUP.md");
env.MONGODB_URI ? add("ok", "MongoDB configured") : add("ok", "MongoDB not set: using the built-in database (nothing breaks)");

// Supabase account safety (live). With "Confirm email" off, anyone can sign up with an address they do not own.
if (process.argv.includes("--live")) {
  const fe = readEnvFile(join(frontend, ".env"));
  const url = fe.VITE_SUPABASE_URL || env.SUPABASE_URL, key = fe.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) add("warn", "Supabase sign-in settings not checked", "Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env");
  else try {
    const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/settings`, { headers: { apikey: key }, signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const s = await res.json();
    s.mailer_autoconfirm === false ? add("ok", "Supabase requires e-mail confirmation") : add("bad", "Supabase does not require e-mail confirmation (accounts can be taken over)", "Supabase > Authentication > Providers > Email > turn 'Confirm email' ON");
    for (const p of ["google", "github"]) s.external?.[p] ? add("ok", `${p} sign-in enabled`) : add("warn", `${p} sign-in is not enabled in Supabase`);
  } catch (e) { add("bad", `Could not read Supabase settings (${e.message})`, "Check the URL and anon key"); }
}

// git
console.log(c.dim("\n  Git / publishing"));
if (git("rev-parse", "--is-inside-work-tree").ok) {
  const remote = git("remote", "get-url", "origin");
  remote.ok ? add("ok", `Remote: ${remote.out.trim()}`) : add("warn", "No git remote called 'origin'", "git remote add origin https://github.com/YOU/studify.git");
  git("check-ignore", "-q", "backend/.env").ok ? add("ok", "backend/.env is git-ignored") : add("bad", "backend/.env is NOT git-ignored: your keys could be pushed", "Add 'backend/.env' to .gitignore");
  git("ls-files", "backend/.env").out.trim() ? add("bad", "backend/.env is already tracked by git", "git rm --cached backend/.env  then change any keys that were pushed") : add("ok", "No secrets tracked by git");
} else add("warn", "Not a git repository yet", "git init && git add -A && git commit -m 'first commit'");

const bad = rows.filter((r) => r === "bad").length, warn = rows.filter((r) => r === "warn").length;
console.log(`\n${bad ? c.bad(`${bad} problem(s) to fix`) : c.ok("No blocking problems")}${warn ? c.warn(`, ${warn} suggestion(s)`) : ""}.\n`);
process.exit(bad ? 1 : 0);
