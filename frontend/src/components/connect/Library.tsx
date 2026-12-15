import { ExternalLink, Flag, Search, Share2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../services/api";
import { useStudyProfile } from "../../store/studyProfile";
import { PLATFORMS } from "../../utils/platforms";
import { Avatar, results, type Say } from "./shared";

type Resource = { id: number; title: string; subject: string; description: string; url: string; source: string; status: string; owner_name: string };
const field = "cg-f w-full rounded-2xl border px-4 py-2.5 text-sm";

export function Library({ say }: { say: Say }) {
  const [items, setItems] = useState<Resource[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", subject: "", url: "", source: "", description: "", i_own_or_may_share: false });
  const [note, setNote] = useState("");
  const load = useCallback(() => api.get(`/connect/resources/?q=${encodeURIComponent(q)}`).then((d) => setItems(results<Resource>(d))).catch(say), [q, say]);
  useEffect(() => { const t = window.setTimeout(() => void load(), 200); return () => window.clearTimeout(t); }, [load]);
  const report = (id: number) => { const reason = prompt("Reason: spam, abuse, copyright or other", "copyright"); if (reason) api.post("/connect/reports/", { target_type: "resource", target_id: id, reason: reason.trim().toLowerCase() }).then(() => setNote("Reported. Thank you.")).catch(say); };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1"><Search size={15} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 opacity-50" /><input className={`${field} cg-ico`} placeholder="Search notes, previous papers, cheat-sheets…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button type="button" className="cg-primary" onClick={() => setOpen(!open)}><Share2 size={15} />Share material</button>
      </div>
      {note && <p role="status" className="cg-soft rounded-2xl px-4 py-2 text-sm">{note}</p>}
      {open && <div className="cg space-y-3 rounded-3xl p-4">
        <p className="text-sm font-semibold">Share study material <span className="font-normal opacity-70">(link only, free for everyone)</span></p>
        <div className="grid gap-2 sm:grid-cols-2"><input className={field} placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /><input className={field} placeholder="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
          <input className={field} placeholder="https:// link (Drive, GitHub, YouTube…)" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /><input className={field} placeholder="Source (who made it / where from)" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} />
          <input className={`${field} sm:col-span-2`} placeholder="Short description (optional)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <label className="flex items-start gap-2 text-xs"><input type="checkbox" className="mt-0.5" checked={f.i_own_or_may_share} onChange={(e) => setF({ ...f, i_own_or_may_share: e.target.checked })} />I made this or have the right to share it. I’m not posting copyrighted books or paid content.</label>
        <button type="button" className="cg-primary" onClick={() => api.post("/connect/resources/", f).then(() => { setF({ ...f, title: "", url: "", source: "", description: "" }); setOpen(false); setNote("Submitted. It appears for others after a moderator approves it."); return load(); }).catch(say)}>Submit for review</button></div>}
      {items.length === 0 && <div className="cg-soft rounded-3xl p-8 text-center text-sm"><p className="text-3xl">📚</p><p className="mt-2 font-semibold">{q ? "Nothing matches your search" : "Nothing shared yet"}</p><p className="mt-1 opacity-70">Be the first to share useful notes with your batch.</p></div>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{items.map((r) => (
        <article key={r.id} className="studify-card flex flex-col gap-2 p-4 text-sm">
          <div className="flex items-start gap-3"><Avatar name={r.owner_name} size={34} /><div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{r.title}</p><p className="text-xs opacity-70">{r.owner_name}</p></div>
            {r.status !== "approved" && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">{r.status}</span>}</div>
          {r.subject && <span className="cg-chip w-fit">{r.subject}</span>}
          {r.description && <p className="text-xs opacity-80">{r.description}</p>}
          <p className="text-xs opacity-60">Source: {r.source}</p>
          <div className="mt-auto flex items-center gap-3 pt-1"><a className="cg-primary !py-1.5" href={r.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} />Open</a><button type="button" className="flex items-center gap-1 text-xs opacity-60 hover:opacity-100" onClick={() => report(r.id)}><Flag size={12} />Report</button></div>
        </article>))}</div>
    </div>
  );
}

export function Links() {
  const { profile } = useStudyProfile();
  const mine = PLATFORMS.filter((p) => profile.links[p.id]);
  return <div className="cg space-y-2 rounded-3xl p-5 text-sm"><p className="font-semibold">Your public links</p>
    {mine.length ? <div className="flex flex-wrap gap-2">{mine.map((p) => <a key={p.id} href={profile.links[p.id]} target="_blank" rel="noopener noreferrer" className="cg-ghost">{p.label} ↗</a>)}</div> : <p className="text-xs opacity-70">Add GitHub, Discord, Replit and more under Profile → Connected platforms so classmates can find you.</p>}</div>;
}
