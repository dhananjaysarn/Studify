import ThemedSelect from "./ui/ThemedSelect";
import { Upload } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";
import { runAiTask } from "../services/aiTools";
import { useStudyProfile } from "../store/studyProfile";

type Paper = { id: number; title: string; board: string; subject: string; semester: string; year: number | null; kind: string; url: string; file_url: string; source: string; status: string; owner_name: string };
const inp = "rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";
const kinds: Record<string, string> = { question_paper: "Question paper", model_answer: "Model answer", syllabus: "Syllabus" };
const res = <T,>(d: unknown): T[] => (Array.isArray(d) ? d : ((d as { results?: T[] })?.results ?? []));

export default function PaperLibrary() {
  const { profile } = useStudyProfile();
  const [items, setItems] = useState<Paper[]>([]);
  const [f, setF] = useState({ q: "", board: "", year: "", semester: "", kind: "" });
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [qText, setQText] = useState("");
  const [style, setStyle] = useState("easy");
  const [ans, setAns] = useState<{ q: string; answer: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [up, setUp] = useState({ title: "", subject: "", board: profile.learner.board, year: "", semester: "", kind: "question_paper", url: "", source: "", rights: false });
  const [file, setFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    if (!api.isConfigured) return;
    const p = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
    try { setItems(res<Paper>(await api.get(`/papers/?${p}`))); } catch { setMsg("Couldn't load the library."); }
  }, [f]);
  useEffect(() => { void load(); }, [load]);

  if (!api.isConfigured) return <section className="rounded-2xl border p-4 text-sm"><p className="font-semibold">Paper library</p><p className="mt-1 text-xs opacity-70">Past papers are shared by students and approved by moderators. Connect the backend to browse and download them.</p></section>;

  async function submit() {
    setMsg("");
    const fd = new FormData();
    fd.append("title", up.title || `${up.subject} ${up.year}`); fd.append("subject", up.subject); fd.append("board", up.board); fd.append("semester", up.semester);
    if (up.year) fd.append("year", up.year); fd.append("kind", up.kind); fd.append("source", up.source); fd.append("rights_confirmed", String(up.rights));
    if (file) fd.append("file", file); else if (up.url) fd.append("url", up.url);
    try { await api.upload("/papers/", fd); setMsg("Submitted. It appears for everyone after a moderator approves it."); setFile(null); setUp({ ...up, title: "", url: "", source: "", rights: false }); await load(); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Couldn't submit."); }
  }
  async function solve() {
    if (!qText.trim()) return;
    setBusy(true); setAns(null);
    try { const r = await runAiTask<{ answers: { q: string; answer: string }[] }>("paper_answers", { text: qText, style }, profile); setAns(r.answers ?? []); }
    catch (e) { setMsg(e instanceof Error ? e.message : "AI unavailable."); }
    setBusy(false);
  }

  return (
    <section className="space-y-4 rounded-2xl border border-[var(--color-border)] p-4">
      <div><h3 className="font-semibold">Past papers library</h3><p className="text-xs opacity-70">Real papers shared by students and checked by moderators. Download the PDF, then paste any question below to get the answer as flash notes, an easy answer or a long answer.</p></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <input className={`${inp} col-span-2`} placeholder="Search subject or title" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <input className={inp} placeholder="Board (e.g. MSBTE)" value={f.board} onChange={(e) => setF({ ...f, board: e.target.value })} />
        <input className={inp} inputMode="numeric" placeholder="Year" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value.replace(/\D/g, "") })} />
        <ThemedSelect className={inp} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="">All types</option>{Object.entries(kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</ThemedSelect>
      </div>
      {msg && <p role="status" className="text-xs">{msg}</p>}
      {items.length === 0 && <p className="text-sm opacity-70">No papers match yet. Be the first to share one below.</p>}
      {items.map((p) => (
        <div key={p.id} className="rounded-xl border p-3 text-sm">
          <p className="font-medium">{p.title}{p.status !== "approved" && <span className="ml-2 rounded-full bg-amber-100 px-2 text-[10px]">{p.status}</span>}</p>
          <p className="text-xs opacity-70">{[p.board, p.subject, p.semester && `Sem ${p.semester}`, p.year, kinds[p.kind]].filter(Boolean).join(" · ")} · Source: {p.source} · Shared by {p.owner_name}</p>
          <div className="mt-2 flex flex-wrap gap-3 text-xs">
            {p.file_url ? <button type="button" className="underline" onClick={() => void api.download(`/papers/${p.id}/download/`, `${p.title}.pdf`).catch((e) => setMsg(e instanceof Error ? e.message : "Couldn't download."))}>Download PDF</button>
              : p.url && <a className="underline" href={p.url} target="_blank" rel="noopener noreferrer">Download / open ↗</a>}
            <button className="underline" onClick={() => { setOpen(open === p.id ? null : p.id); setAns(null); setQText(""); }}>Get answers for a question</button>
          </div>
          {open === p.id && <div className="mt-3 space-y-2 border-t pt-3">
            <textarea className={`${inp} w-full`} rows={3} placeholder={`Paste a question from ${p.title}`} value={qText} onChange={(e) => setQText(e.target.value)} />
            <div className="flex flex-wrap gap-2"><ThemedSelect className={inp} value={style} onChange={(e) => setStyle(e.target.value)}><option value="flash">Flash notes</option><option value="easy">Easy answer</option><option value="long">Long answer</option></ThemedSelect>
              <button disabled={busy} onClick={solve} className="rounded-lg bg-[var(--color-primary)] px-4 text-sm text-white">{busy ? "Thinking…" : "Get answer"}</button></div>
            {ans?.map((a, i) => <div key={i} className="rounded-lg bg-[var(--color-primary-soft)] p-3 text-sm"><p className="whitespace-pre-wrap">{a.answer}</p></div>)}
            {ans && <p className="text-[11px] opacity-60">AI-written. Check important points against your textbook.</p>}</div>}
        </div>))}
      <section className="rounded-xl border p-5">
        <div className="flex items-center gap-2 mb-3">
          <Upload size={16} />
          <h4 className="font-semibold">Upload a past paper (PDF)</h4>
        </div>
        <p className="text-xs opacity-70 mb-4">Share a previous year question paper, model answer, or syllabus PDF. It appears for everyone after a moderator approves it. Max 10 MB.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <input className={inp} placeholder="Subject" value={up.subject} onChange={(e) => setUp({ ...up, subject: e.target.value })} />
          <input className={inp} placeholder="Title (optional)" value={up.title} onChange={(e) => setUp({ ...up, title: e.target.value })} />
          <input className={inp} placeholder="Board / university" value={up.board} onChange={(e) => setUp({ ...up, board: e.target.value })} />
          <input className={inp} inputMode="numeric" placeholder="Year" value={up.year} onChange={(e) => setUp({ ...up, year: e.target.value.replace(/\D/g, "") })} />
          <input className={inp} placeholder="Semester" value={up.semester} onChange={(e) => setUp({ ...up, semester: e.target.value })} />
          <ThemedSelect className={inp} value={up.kind} onChange={(e) => setUp({ ...up, kind: e.target.value })}>{Object.entries(kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</ThemedSelect>
          <input className={`${inp} sm:col-span-2`} placeholder="Source (e.g. board website page it came from)" value={up.source} onChange={(e) => setUp({ ...up, source: e.target.value })} />
          <label className="text-xs sm:col-span-2">PDF file <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          <input className={`${inp} sm:col-span-2`} placeholder="…or an https link to the paper" value={up.url} onChange={(e) => setUp({ ...up, url: e.target.value })} />
          <label className="flex items-start gap-2 text-xs sm:col-span-2"><input type="checkbox" checked={up.rights} onChange={(e) => setUp({ ...up, rights: e.target.checked })} />This paper is publicly published by the board/university, or I have the right to share it.</label>
          <button onClick={submit} className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm text-white sm:col-span-2">Submit for review</button>
        </div>
      </section>
    </section>
  );
}
