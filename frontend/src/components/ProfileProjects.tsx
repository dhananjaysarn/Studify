import ThemedSelect from "./ui/ThemedSelect";
import { useState } from "react";
import Card from "./Card";
import { useAppContext } from "../context/AppContext";
import { useStudyProfile } from "../store/studyProfile";
import { cleanUrl, detectPlatform, parseGitHub } from "../utils/platforms";

type Repo = { id: number; name: string; description: string | null; html_url: string; homepage: string | null; language: string | null; fork: boolean; topics?: string[] };
const inp = "w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm";

export default function ProfileProjects() {
  const { addProject, projects } = useAppContext();
  const { profile } = useStudyProfile();
  const [f, setF] = useState({ name: "", description: "", tech: "", repo: "", live: "", status: "In progress", role: "Owner" });
  const [msg, setMsg] = useState("");
  const [gh, setGh] = useState(() => (profile.links.github ?? "").split("github.com/")[1]?.split("/")[0] ?? "");
  const [repos, setRepos] = useState<Repo[]>([]);
  const [sel, setSel] = useState<number[]>([]);

  async function add() {
    const repo = f.repo ? cleanUrl(f.repo) : null, live = f.live ? cleanUrl(f.live) : null;
    if (!f.name.trim()) return setMsg("Project name is required.");
    if ((f.repo && !repo) || (f.live && !live)) return setMsg("One of the links is not a valid web address.");
    const links = [repo && { label: detectPlatform(repo), url: repo }, live && { label: `Live: ${detectPlatform(live)}`, url: live }].filter(Boolean) as { label: string; url: string }[];
    setMsg("");
    const saved = await addProject({ name: f.name.trim(), description: f.description.trim(), technologies: f.tech.split(",").map((t) => t.trim()).filter(Boolean), role: f.role, progress: f.status === "Completed" ? 100 : f.status === "In progress" ? 50 : 0, status: f.status, milestones: [], links });
    if (!saved) return;
    setF({ ...f, name: "", description: "", tech: "", repo: "", live: "" }); setMsg("Project added.");
  }

  async function loadRepos() {
    const target = parseGitHub(gh); if (!target) return setMsg("Enter a GitHub username, profile link or repository link.");
    const { user: u, repo } = target;
    setMsg("Loading repositories…");
    try {
      const r = await fetch(repo ? `https://api.github.com/repos/${u}/${repo}` : `https://api.github.com/users/${u}/repos?per_page=40&sort=updated`);
      if (r.status === 404) return setMsg(repo ? "Repository not found. Private repositories can't be imported; add it by hand above." : "GitHub user not found.");
      if (r.status === 403) return setMsg("GitHub's free rate limit reached. Try again in an hour.");
      if (!r.ok) throw new Error();
      const list = (repo ? [(await r.json()) as Repo] : ((await r.json()) as Repo[]).filter((x) => !x.fork)).filter((x) => !projects.some((p) => p.links?.some((l) => l.url === x.html_url)));
      setRepos(list); setSel([]); setMsg(list.length ? `${list.length} repositories found. Tick the ones to add.` : "No new public repositories to import.");
    } catch { setMsg("Couldn't reach GitHub."); }
  }
  async function importSel() {
    const failed: number[] = [];
    for (const r of repos.filter((item) => sel.includes(item.id))) {
      const home = r.homepage ? cleanUrl(r.homepage) : null;
      const saved = await addProject({ name: r.name, description: r.description ?? "", technologies: [r.language, ...(r.topics ?? [])].filter(Boolean) as string[], role: "Owner", progress: 50, status: "In progress", milestones: [],
        links: [{ label: "GitHub", url: r.html_url }, ...(home ? [{ label: "Live", url: home }] : [])] });
      if (!saved) failed.push(r.id);
    }
    setRepos(repos.filter((r) => failed.includes(r.id)));
    setSel(failed);
    setMsg(failed.length ? "Some repositories could not be imported. Retry the remaining selections." : "Imported. Update progress and status any time.");
  }

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold">Add a project</h2>
      <p className="text-xs opacity-70">Link it to GitHub, Replit, GitLab, Vercel, Hugging Face or anywhere else. It appears under My projects with a button to open it.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <input className={inp} placeholder="Project name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className={inp} placeholder="Technologies (comma separated)" value={f.tech} onChange={(e) => setF({ ...f, tech: e.target.value })} />
        <input className={inp} placeholder="Repository link (GitHub / GitLab / Replit)" value={f.repo} onChange={(e) => setF({ ...f, repo: e.target.value })} />
        <input className={inp} placeholder="Live demo link (optional)" value={f.live} onChange={(e) => setF({ ...f, live: e.target.value })} />
        <ThemedSelect className={inp} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{["Planned", "In progress", "Completed"].map((s) => <option key={s}>{s}</option>)}</ThemedSelect>
        <input className={inp} placeholder="Your role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} />
        <textarea className={`${inp} sm:col-span-2`} placeholder="What does it do?" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <button onClick={add} className="mt-2 rounded-lg bg-[var(--color-primary)] px-4 py-1.5 text-sm text-white">Add project</button>

      <div className="mt-5 border-t pt-4">
        <p className="text-sm font-medium">Import from GitHub</p>
        <div className="mt-2 flex gap-2"><input className={inp} placeholder="GitHub username or repo link" value={gh} onChange={(e) => setGh(e.target.value)} />
          <button onClick={loadRepos} className="shrink-0 rounded-lg border px-3 text-sm">Fetch repos</button></div>
        {repos.length > 0 && <>
          <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto text-sm">{repos.map((r) => (
            <li key={r.id}><label className="flex items-start gap-2"><input type="checkbox" checked={sel.includes(r.id)} onChange={() => setSel(sel.includes(r.id) ? sel.filter((x) => x !== r.id) : [...sel, r.id])} />
              <span><strong>{r.name}</strong>{r.language ? ` · ${r.language}` : ""}<span className="block text-xs opacity-70">{r.description}</span></span></label></li>))}</ul>
          <button onClick={importSel} disabled={!sel.length} className="mt-2 rounded-lg bg-emerald-600 px-4 py-1.5 text-sm text-white disabled:opacity-40">Add {sel.length} selected</button></>}
      </div>
      {msg && <p className="mt-3 text-xs">{msg}</p>}
    </Card>
  );
}
