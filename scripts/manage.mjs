// `npm run backup`, `npm run backup:verify -- <folder>`, `npm run restore -- <folder> --yes-overwrite`  : run any Django command with the project's own Python.
import { backend, findPython, run } from "./lib.mjs";
const py = findPython();
if (!py) { console.error("Python 3 not found."); process.exit(1); }
process.exit(run(py.cmd, [...py.args, "manage.py", ...process.argv.slice(2)], { cwd: backend }).ok ? 0 : 1);
