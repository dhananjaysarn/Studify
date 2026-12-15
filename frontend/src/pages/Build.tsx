import { Hammer } from "lucide-react";
import { useState } from "react";
import TeamHub from "../components/build/TeamHub";
import PageAICard from "../components/PageAICard";
import ProfileProjects from "../components/ProfileProjects";
import { useAppContext } from "../context/AppContext";
import { detectPlatform } from "../utils/platforms";

export default function Build() {
  const { projects, deleteProject } = useAppContext();
  const [selected, setSelected] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <div className="space-y-6">
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-[var(--color-primary)]"><Hammer size={14} />Build</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Turn ideas into projects</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">Your projects are saved to your account and also appear on your profile.</p>
      </header>

      <PageAICard title="AI Project Planner" items={[
        { label: "Plan a project", q: "Help me plan a student project for my target role: scope, features, tech stack and a 4-week timeline.", format: "steps" },
        { label: "Startup idea check", q: "Help me define the problem, solution and target users for a startup idea. Ask me about my idea first.", format: "steps" },
        { label: "MVP checklist", q: "Give me a checklist for building an MVP in 2 weeks.", format: "flash_notes" },
        { label: "README help", q: "What should a good GitHub README for a student project include?", format: "flash_notes" }]} />

      <section className="grid gap-6 lg:grid-cols-2">
        <ProfileProjects />
        <div className="space-y-3">
          <h2 className="text-base font-semibold">My projects ({projects.length})</h2>
          {projects.length === 0 && <p className="rounded-xl border p-4 text-sm">No projects yet. Add one or import from GitHub.</p>}
          {projects.map((p) => (
            <div key={p.id} className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
              <div className="flex items-start justify-between gap-2"><p className="font-medium">{p.name}</p><span className="text-xs opacity-70">{p.status}</span></div>
              {p.description && <p className="mt-1 text-xs opacity-80">{p.description}</p>}
              {p.technologies?.length > 0 && <p className="mt-1 text-[11px] opacity-70">{p.technologies.join(" · ")}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {p.links?.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full border px-2.5 py-0.5 text-[11px]">{l.label || detectPlatform(l.url)} ↗</a>)}
                <button type="button" className="rounded-lg border px-2.5 py-0.5 text-[11px]" onClick={() => { setSelected(Number(p.id)); window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); }}>Open workspace</button>
                <button type="button" className="ml-auto text-[11px] text-red-500" onClick={() => { if (confirm(`Delete ${p.name}?`)) { void deleteProject(p.id); if (selected === Number(p.id)) setSelected(null); setRefreshKey((k) => k + 1); } }}>Delete</button>
              </div>
            </div>))}
        </div>
      </section>

      <TeamHub selected={selected} onSelect={setSelected} refreshKey={refreshKey} />

    </div>
  );
}
