import ThemedSelect from "./ui/ThemedSelect";
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";
import { downloadText, toMarkdown } from "../utils/markdown";

type Saved = { id: string; title: string; subject: string; kind: string; source_url: string; content: unknown; saved_at: string };
const inp = "rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";

/** The student's own saved AI notes, quizzes, flashcards and library readings (stored in the secondary document database). */
export default function SavedMaterial() {
  const [items, setItems] = useState<Saved[]>([]);
  const [subject, setSubject] = useState("");
  const [kind, setKind] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [find, setFind] = useState("");
  const load = useCallback(async () => {
    if (!api.isConfigured) return;
    try { const p = new URLSearchParams(Object.entries({ subject, kind }).filter(([, v]) => v)); setItems(((await api.get<{ results: Saved[] }>(`/saved/?${p}`)) ?? { results: [] }).results); setErr(""); } catch { setErr("Couldn't load your saved material."); }
  }, [subject, kind]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const h = () => void load(); window.addEventListener("studify:saved", h); return () => window.removeEventListener("studify:saved", h); }, [load]);
  if (!api.isConfigured) return <section className="mb-6 rounded-2xl border p-4 text-sm"><p className="font-semibold">My saved material</p><p className="mt-1 text-xs opacity-70">Notes, quizzes, flashcards and readings you save appear here. Connect the backend to use it.</p></section>;

  return (
    <section className="mb-6 rounded-2xl border border-[var(--color-border)] p-4">
      <div className="flex flex-wrap items-center gap-2"><h3 className="mr-auto font-semibold">My saved material</h3>
        <input className={inp} placeholder="Search saved" aria-label="Search saved" value={find} onChange={(e) => setFind(e.target.value)} />
        <input className={inp} placeholder="Filter by subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <ThemedSelect className={inp} value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Type"><option value="">All types</option>{["notes", "quiz", "flashcards", "plan", "answer", "library"].map((k) => <option key={k}>{k}</option>)}</ThemedSelect></div>
      {err && <p role="alert" className="mt-2 text-xs text-red-500">{err}</p>}
      {items.length === 0 && !err && <p className="mt-3 text-sm opacity-70">Nothing saved yet. Use Save in the library or the AI tools.</p>}
      {items.filter((s) => `${s.title} ${s.subject}`.toLowerCase().includes(find.trim().toLowerCase())).map((s) => (
        <div key={s.id} className="mt-2 rounded-xl border p-3 text-sm">
          <div className="flex items-start justify-between gap-2"><button className="text-left font-medium" onClick={() => setOpen(open === s.id ? null : s.id)}>{s.title}</button><span className="shrink-0 rounded-full bg-[var(--color-primary-soft)] px-2 text-[10px]">{s.kind}</span></div>
          <p className="text-xs opacity-60">{[s.subject, new Date(s.saved_at).toLocaleDateString()].filter(Boolean).join(" · ")}</p>
          {open === s.id && <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-[var(--color-primary-soft)] p-3 text-xs">{typeof s.content === "string" ? s.content : toMarkdown(s.content)}</pre>}
          <div className="mt-2 flex gap-3 text-xs">
            <button className="underline" onClick={() => downloadText(`${s.title}.md`, `# ${s.title}\n\n${typeof s.content === "string" ? s.content : toMarkdown(s.content)}\n`)}>Download</button>
            {s.source_url && <a className="underline" href={s.source_url} target="_blank" rel="noopener noreferrer">Source ↗</a>}
            <button className="text-red-500" onClick={async () => { if (confirm(`Delete "${s.title}"?`)) { await api.delete(`/saved/${s.id}/`).catch(() => alert("Could not delete. Check your connection and try again.")); await load(); } }}>Delete</button></div>
        </div>))}
    </section>
  );
}
