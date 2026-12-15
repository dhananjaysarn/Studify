// `npm run verify -- --api https://YOUR.onrender.com --site https://YOU.github.io/studify`  (checks the LIVE site)
import { findPython, root, run } from "./lib.mjs";
const py = findPython();
if (!py) { console.error("Python 3 not found."); process.exit(1); }
process.exit(run(py.cmd, [...py.args, "scripts/verify_live.py", ...process.argv.slice(2)], { cwd: root }).code);
