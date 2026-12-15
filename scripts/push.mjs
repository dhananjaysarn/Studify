// `npm run push -- "what I changed"`   checks -> commit -> pull --rebase -> push.  Refuses to push secrets.
// Flags: --full (run every test first)   --skip-checks (not recommended)   --no-pull
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { c, git, root, run } from "./lib.mjs";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const message = args.filter((a) => !a.startsWith("--")).join(" ").trim() || `Update Studify (${new Date().toISOString().slice(0, 16).replace("T", " ")})`;
const die = (m, hint = "") => { console.error(c.bad(`\n${m}`) + (hint ? `\n${hint}` : "") + "\n"); process.exit(1); };
const step = (m) => console.log(c.cyan(`\n> ${m}`));

if (!git("rev-parse", "--is-inside-work-tree").ok) {
  die("This folder is not a git repository yet.", `Run once:\n  git init -b main\n  git remote add origin https://github.com/YOUR-USERNAME/studify.git\nthen: npm run push -- "first commit"`);
}
const branch = git("rev-parse", "--abbrev-ref", "HEAD").out.trim();
const hasRemote = git("remote", "get-url", "origin").ok;

// 1. secrets must never be tracked
step("Checking that no secrets will be pushed");
const tracked = git("ls-files").out.split("\n").filter(Boolean);
const forbidden = tracked.filter((f) => /(^|\/)\.env$/.test(f) || /\.sqlite3$/.test(f) || /(^|\/)node_modules\//.test(f) || /(^|\/)\.venv\//.test(f) || /private_media\//.test(f));
if (forbidden.length) die(`These files are tracked by git and must not be pushed:\n  ${forbidden.slice(0, 8).join("\n  ")}`, `Fix:  git rm -r --cached <file>   then commit. If a real key was ever pushed, create a new key.`);

const PLACEHOLDER = /^(pass(word)?|pwd|secret|x{3,}|\*+|changeme|example|your[-_a-z]*|<.*>|\$\{.*\}|\{.*\}|%s)$/i;
// a secret committed in the PAST stays in git history even after the file is removed
const past = git("log", "--all", "--format=%h", "--", "backend/.env").out.trim();
if (past) console.log(c.warn(`  WARNING: backend/.env was committed in the past (commit ${past.split("\n")[0]}). If this repo is public or was ever pushed, treat those keys as leaked:\n  create new Gemini/Supabase/Mongo keys, then remove the file from history (git filter-repo) or start a fresh repo.`));

const SECRET_PATTERNS = [
  [/AIza[0-9A-Za-z_\-]{35}/, "Google/Gemini API key"], [/sb_secret_[A-Za-z0-9_\-]{20,}/, "Supabase secret key"],
  [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, "private key"],
  // placeholders such as user:pass@, <password>, YOUR_PASSWORD, xxxx are documentation, not secrets
  [/mongodb(?:\+srv)?:\/\/([^\s:@\/]+):([^\s@\/]{3,})@/, "MongoDB connection string with a password", (m) => PLACEHOLDER.test(m[2]) || PLACEHOLDER.test(m[1]) && PLACEHOLDER.test(m[2])],
  [/ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/, "GitHub token"], [/gsk_[A-Za-z0-9]{30,}/, "Groq API key"],
  [/"role"\s*:\s*"service_role"|service_role_key\s*=\s*\S{20,}/i, "Supabase service-role key"],
];
const candidates = [...new Set([...git("ls-files", "-m", "-o", "--exclude-standard").out.split("\n"), ...git("diff", "--name-only", "--cached").out.split("\n")])].filter(Boolean);
const leaks = [];
for (const f of candidates) {
  const p = join(root, f);
  if (!existsSync(p) || statSync(p).size > 1_000_000 || /\.(png|jpe?g|webp|gif|ico|zip|pdf|woff2?|lock)$|package-lock\.json$/.test(f)) continue;
  const text = readFileSync(p, "utf8");
  for (const [re, what, isPlaceholder] of SECRET_PATTERNS) {
    const m = text.match(re);
    if (m && !(isPlaceholder && isPlaceholder(m))) leaks.push(`${f}  (${what})`);
  }
}
if (leaks.length) die(`Possible secrets found. Nothing was committed:\n  ${leaks.join("\n  ")}`, `Move them to backend/.env (git-ignored) or to GitHub/Render secrets, then run again.`);
console.log(c.ok("  No secrets found."));

// 2. tests
if (!flags.has("--skip-checks")) {
  step(flags.has("--full") ? "Running every check (about 3 minutes)" : "Running quick checks (about 1 minute; use --full for everything)");
  const r = run(process.execPath, [join(root, "scripts", "check.mjs"), ...(flags.has("--full") ? [] : ["--fast"])]);
  if (!r.ok) die("Checks failed, so nothing was pushed.", "Fix the problem above, or run `npm run push -- --skip-checks` only if you are sure.");
}

// 3. commit
step("Committing");
git("add", "-A");
if (git("diff", "--cached", "--quiet").ok) console.log("  Nothing new to commit.");
else {
  const r = git("commit", "-m", message);
  if (!r.ok) die("Commit failed.", r.out.slice(0, 400));
  console.log(c.ok(`  Committed: ${message}`));
}

// 4. push
if (!hasRemote) die("No remote called 'origin'.", "Run:  git remote add origin https://github.com/YOUR-USERNAME/studify.git   then try again.");
if (!flags.has("--no-pull")) {
  step(`Getting the latest from origin/${branch}`);
  const pull = git("pull", "--rebase", "origin", branch);
  if (!pull.ok && !/couldn't find remote ref|no such ref/i.test(pull.out)) die("Could not merge the latest changes from GitHub.", `${pull.out.slice(0, 500)}\nResolve the conflicts (git status), run: git rebase --continue   then push again.`);
}
step(`Pushing to origin/${branch}`);
const push = run("git", ["push", "-u", "origin", branch], { quiet: true });
if (!push.ok) die("Push failed.", `${push.out.slice(0, 600)}\nUsual causes: not logged in to GitHub (use a Personal Access Token as the password, or GitHub Desktop / 'gh auth login'), or no permission on the repo.`);
console.log(c.ok("  Pushed."));

const url = git("remote", "get-url", "origin").out.trim().replace(/\.git$/, "").replace(/^git@github\.com:/, "https://github.com/");
console.log(`\n${c.bold("Done. What happens next:")}
  1. Render rebuilds the API (3-5 minutes)   -> Render dashboard > studify-api > Events
  2. GitHub Pages rebuilds the website       -> ${url}/actions
  3. When both finish, check the LIVE site:
       npm run verify -- --api https://YOUR-SERVICE.onrender.com --site https://YOU.github.io/studify
`);
