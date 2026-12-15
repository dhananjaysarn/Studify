import { Plus, X } from "lucide-react";
import { useState } from "react";
import { api } from "../../services/api";
import Modal from "../Modal";
import type { Say } from "./shared";

const CATS = ["General", "Exams", "DSA", "Web Dev", "DBMS", "AI / ML", "Placements", "Projects", "Hackathons", "Mental calm"];
const ICONS = ["📚", "💻", "🧠", "🚀", "🎯", "🧪", "📐", "🏆", "☕", "🌱", "🎧", "🔥"];
const field = "cg-f w-full rounded-2xl border px-4 py-2.5 text-sm";

export function NewGroupModal({ open, onClose, onCreated, say }: { open: boolean; onClose: () => void; onCreated: (id: number) => void; say: Say }) {
  const [f, setF] = useState({ name: "", description: "", category: "General", emoji: "📚" });
  const [busy, setBusy] = useState(false);
  async function create() {
    if (!f.name.trim() || busy) return;
    setBusy(true);
    try { const c = await api.post<{ id: number }>("/connect/communities/", { ...f, name: f.name.trim() }); setF({ ...f, name: "", description: "" }); if (c) onCreated(c.id); } catch (e) { say(e); }
    setBusy(false);
  }
  return (
    <Modal open={open} onClose={onClose} title="Create a study group" description="A calm place to chat, share notes and plan together.">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">{ICONS.map((e) => <button key={e} type="button" onClick={() => setF({ ...f, emoji: e })} className={`h-10 w-10 rounded-2xl text-xl transition ${f.emoji === e ? "bg-white/80 shadow ring-2 ring-[var(--color-primary)]" : "bg-white/30 hover:bg-white/60"}`}>{e}</button>)}</div>
        <input className={field} placeholder="Group name (e.g. DBMS Exam Prep)" maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus />
        <input className={field} placeholder="What is this group about? (optional)" maxLength={500} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <div className="flex flex-wrap gap-1.5">{CATS.map((c) => <button key={c} type="button" className="cg-chip" data-on={f.category === c} onClick={() => setF({ ...f, category: c })}>{c}</button>)}</div>
        <div className="flex justify-end gap-2 pt-1"><button type="button" className="cg-ghost" onClick={onClose}>Cancel</button><button type="button" className="cg-primary" disabled={!f.name.trim() || busy} onClick={() => void create()}>Create group</button></div>
      </div>
    </Modal>
  );
}

export function NewChatModal({ open, onClose, onOpened, say }: { open: boolean; onClose: () => void; onOpened: (id: number) => void; say: Say }) {
  const [identifier, setIdentifier] = useState("");
  const [busy, setBusy] = useState(false);
  async function go() {
    if (!identifier.trim() || busy) return;
    setBusy(true);
    try { const r = await api.post<{ id: number }>("/connect/communities/dm/", { identifier: identifier.trim() }); setIdentifier(""); if (r) onOpened(r.id); } catch (e) { say(e); }
    setBusy(false);
  }
  return (
    <Modal open={open} onClose={onClose} title="New private chat" description="Message a classmate using their Studify ID or the email they registered with.">
      <div className="space-y-3">
        <input className={field} type="text" placeholder="STU-… or classmate@example.com" value={identifier} autoFocus onChange={(e) => setIdentifier(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void go(); }} />
        <div className="flex justify-end gap-2"><button type="button" className="cg-ghost" onClick={onClose}>Cancel</button><button type="button" className="cg-primary" disabled={!identifier.trim() || busy} onClick={() => void go()}>Start chat</button></div>
      </div>
    </Modal>
  );
}

export function JoinCodeModal({ open, onClose, onJoined, say, initial = "" }: { open: boolean; onClose: () => void; onJoined: (id: number) => void; say: Say; initial?: string }) {
  const [code, setCode] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function go() {
    const c = code.trim().split("join=").pop()?.trim() ?? "";
    if (!c || busy) return;
    setBusy(true);
    try { const r = await api.post<{ id: number }>("/connect/communities/join-code/", { code: c }); setCode(""); if (r) onJoined(r.id); } catch (e) { say(e); }
    setBusy(false);
  }
  return (
    <Modal open={open} onClose={onClose} title="Join with an invite" description="Paste the invite link or code a friend sent you.">
      <div className="space-y-3">
        <input className={field} placeholder="Invite link or code" value={code} autoFocus onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void go(); }} />
        <div className="flex justify-end gap-2"><button type="button" className="cg-ghost" onClick={onClose}>Cancel</button><button type="button" className="cg-primary" disabled={!code.trim() || busy} onClick={() => void go()}>Join group</button></div>
      </div>
    </Modal>
  );
}

export function PollModal({ open, onClose, base, say, done }: { open: boolean; onClose: () => void; base: string; say: Say; done: () => void }) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState(["", ""]);
  const [busy, setBusy] = useState(false);
  const ready = q.trim() && opts.filter((o) => o.trim()).length >= 2;
  async function go() {
    if (!ready || busy) return;
    setBusy(true);
    try { await api.post(`${base}/polls/`, { question: q.trim(), options: opts.filter((o) => o.trim()) }); setQ(""); setOpts(["", ""]); done(); } catch (e) { say(e); }
    setBusy(false);
  }
  return (
    <Modal open={open} onClose={onClose} title="Create a poll" description="Great for picking a revision day, deciding a topic or a quick doubt check.">
      <div className="space-y-2.5">
        <input className={field} placeholder="Question (e.g. Which day for revision?)" maxLength={200} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        {opts.map((o, i) => <div key={i} className="flex gap-2"><input className={field} placeholder={`Option ${i + 1}`} maxLength={80} value={o} onChange={(e) => setOpts(opts.map((x, k) => (k === i ? e.target.value : x)))} />{opts.length > 2 && <button type="button" aria-label="Remove option" className="cg-icon-btn" onClick={() => setOpts(opts.filter((_, k) => k !== i))}><X size={15} /></button>}</div>)}
        {opts.length < 6 && <button type="button" className="cg-chip inline-flex items-center gap-1" onClick={() => setOpts([...opts, ""])}><Plus size={13} />Add option</button>}
        <div className="flex justify-end gap-2 pt-1"><button type="button" className="cg-ghost" onClick={onClose}>Cancel</button><button type="button" className="cg-primary" disabled={!ready || busy} onClick={() => void go()}>Send poll</button></div>
      </div>
    </Modal>
  );
}
