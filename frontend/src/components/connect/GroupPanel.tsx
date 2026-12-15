import { CalendarPlus, Check, CheckCircle2, Copy, Crown, Download, FileText, Link2, LogOut, MessageSquare, Pause, Play, RotateCcw, Share2, Timer, UserMinus, UserPlus, Users, Video, X, CalendarDays, HelpCircle } from "lucide-react";
import { appUrl } from "../../utils/appUrl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../services/api";
import { sizeLabel } from "../../services/files";
import ThemedDateTimePicker from "../ui/ThemedDateTimePicker";
import { BellOff, BellRing, Camera, RefreshCw, ShieldPlus } from "lucide-react";
import { Avatar, clock, mutedChats, roomId, results, toggleMute, type Chat, type Msg, type Say } from "./shared";

type Tab = "about" | "members" | "files" | "board" | "events" | "focus";
const field = "cg-f w-full rounded-2xl border px-3.5 py-2 text-sm";

export default function GroupPanel({ chat, msgs, onClose, say, toast, onChanged, onBackToList, onSend }: {
  chat: Chat; msgs: Msg[]; onClose: () => void; say: Say; toast: (m: string) => void; onChanged: () => void; onBackToList: () => void; onSend: (text: string) => Promise<void>;
}) {
  const [tab, setTab] = useState<Tab>("about");
  const isGroup = chat.kind === "group";
  const tabs: { id: Tab; label: string }[] = [{ id: "about", label: "About" }, ...(isGroup ? [{ id: "members" as Tab, label: "Members" }] : []), { id: "files", label: "Files" }, ...(isGroup ? [{ id: "board" as Tab, label: "Q&A" }] : []), { id: "events", label: "Sessions" }, { id: "focus", label: "Focus" }];
  return (
    <div className="absolute inset-0 z-40 flex justify-end bg-[rgba(48,29,18,.18)] backdrop-blur-[3px]" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="cg-scroll flex h-full w-full flex-col overflow-hidden border-l border-white/70 bg-[linear-gradient(160deg,rgba(255,255,255,.82),rgba(255,247,235,.66))] shadow-2xl backdrop-blur-2xl sm:w-[390px]" style={{ animation: "cg-pop .3s ease both" }}>
        <div className="flex items-center gap-3 border-b border-white/60 px-4 py-3"><Avatar name={chat.display_name} emoji={chat.emoji} group={isGroup} photo={chat.has_photo ? { chatId: chat.id, v: chat.photo_v } : null} size={38} /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{chat.display_name}</p><p className="text-xs text-[var(--color-text-muted)]">{isGroup ? `${chat.members} member${chat.members === 1 ? "" : "s"}` : "Private chat"}</p></div><button type="button" aria-label="Close" className="cg-icon-btn" onClick={onClose}><X size={18} /></button></div>
        <div className="cg-scroll flex gap-1.5 overflow-x-auto border-b border-white/60 px-3 py-2">{tabs.map((t) => <button key={t.id} type="button" className="cg-chip shrink-0" data-on={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}</div>
        <div className="cg-scroll min-h-0 flex-1 overflow-y-auto p-4">
          {tab === "about" && <About chat={chat} say={say} toast={toast} onChanged={onChanged} onLeft={() => { onClose(); onBackToList(); }} />}
          {tab === "members" && <Members chat={chat} say={say} />}
          {tab === "files" && <Files chat={chat} msgs={msgs} say={say} />}
          {tab === "board" && <Board chat={chat} say={say} />}
          {tab === "events" && <Events chat={chat} say={say} toast={toast} />}
          {tab === "focus" && <Focus chat={chat} toast={toast} onSend={onSend} />}
        </div>
      </aside>
    </div>
  );
}

function MuteButton({ chat, toast, onChanged }: { chat: Chat; toast: (m: string) => void; onChanged: () => void }) {
  const [muted, setMuted] = useState(() => mutedChats().includes(chat.id));
  return <button type="button" className="cg-ghost w-full" aria-pressed={muted} onClick={() => { const on = toggleMute(chat.id); setMuted(on); toast(on ? "Chat muted on this device" : "Chat unmuted"); onChanged(); }}>{muted ? <BellRing size={15} /> : <BellOff size={15} />}{muted ? "Unmute notifications" : "Mute notifications"}</button>;
}

function About({ chat, say, toast, onChanged, onLeft }: { chat: Chat; say: Say; toast: (m: string) => void; onChanged: () => void; onLeft: () => void }) {
  const link = appUrl(`/connect?join=${chat.invite_code}`);
  const pickPhoto = useRef<HTMLInputElement>(null);
  const share = () => { if (navigator.share) void navigator.share({ title: `Join ${chat.name} on Studify`, url: link }).catch(() => undefined); else { void navigator.clipboard?.writeText(link); toast("Invite link copied"); } };
  if (chat.kind === "dm") return <div className="space-y-3 text-center"><div className="flex justify-center"><Avatar name={chat.display_name} size={84} online={chat.peer?.online} /></div><p className="text-lg font-semibold">{chat.display_name}</p><p className="text-sm text-[var(--color-text-muted)]">{chat.peer?.online ? "Online now" : "Offline"} · Only the two of you can see this chat.</p><MuteButton chat={chat} toast={toast} onChanged={onChanged} /></div>;
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-2 text-center"><Avatar name={chat.name} emoji={chat.emoji} group size={84} photo={chat.has_photo ? { chatId: chat.id, v: chat.photo_v } : null} />
        {chat.can_manage && <div className="flex gap-2 text-xs"><button type="button" className="cg-chip" onClick={() => pickPhoto.current?.click()}><Camera size={12} className="mr-1 inline" />{chat.has_photo ? "Change picture" : "Add picture"}</button>{chat.has_photo && <button type="button" className="cg-chip" onClick={() => void api.delete(`/connect/communities/${chat.id}/photo/`).then(() => { toast("Picture removed"); onChanged(); }).catch(say)}>Remove</button>}</div>}
        <input ref={pickPhoto} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; const fd = new FormData(); fd.append("photo", f); void api.upload(`/connect/communities/${chat.id}/photo/`, fd).then(() => { toast("Group picture updated"); onChanged(); }).catch(say); }} /><p className="text-lg font-semibold">{chat.name}</p><span className="cg-chip">{chat.category}</span>{chat.description && <p className="text-sm text-[var(--color-text-secondary)]">{chat.description}</p>}</div>
      {chat.invite_code && <div className="cg-soft rounded-3xl p-4"><p className="flex items-center gap-1.5 text-sm font-semibold"><Link2 size={15} />Invite friends</p><p className="mt-1 break-all rounded-xl bg-white/50 px-3 py-2 text-xs">{link}</p>
        <div className="mt-2 flex gap-2"><button type="button" className="cg-ghost flex-1" onClick={() => { void navigator.clipboard?.writeText(link); toast("Invite link copied"); }}><Copy size={14} />Copy</button><button type="button" className="cg-primary flex-1" onClick={share}><Share2 size={14} />Share</button></div>
        {chat.owner && <button type="button" className="mt-2 flex w-full items-center justify-center gap-1.5 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-primary)]" onClick={() => { if (confirm("Make a new invite link? The old link will stop working.")) void api.post(`/connect/communities/${chat.id}/invite/`, {}).then(() => { toast("New invite link created"); onChanged(); }).catch(say); }}><RefreshCw size={12} />Reset invite link</button>}</div>}
      <MuteButton chat={chat} toast={toast} onChanged={onChanged} />
      <button type="button" className="cg-ghost w-full !text-red-600" onClick={() => { if (confirm(`Leave ${chat.name}?`)) void api.post(`/connect/communities/${chat.id}/leave/`, {}).then(() => { onChanged(); onLeft(); }).catch(say); }}><LogOut size={15} />Leave group</button>
    </div>
  );
}

type Member = { id: number; name: string; email: string; is_owner: boolean; is_mod: boolean; me: boolean; online: boolean };
function Members({ chat, say }: { chat: Chat; say: Say }) {
  const [list, setList] = useState<Member[]>([]);
  const [identifier, setIdentifier] = useState("");
  const [note, setNote] = useState("");
  const load = useCallback(() => api.get(`/connect/communities/${chat.id}/members/`).then((d) => setList(results<Member>(d))).catch(() => undefined), [chat.id]);
  useEffect(() => { void load(); const t = window.setInterval(() => { if (!document.hidden) void load(); }, 15000); return () => window.clearInterval(t); }, [load]);
  async function add() {
    if (!identifier.trim()) return; setNote("");
    try { const r = await api.post<{ message: string }>(`/connect/communities/${chat.id}/members/`, { identifier: identifier.trim() }); setNote(r?.message ?? "Done."); setIdentifier(""); await load(); } catch (e) { say(e); }
  }
  const sorted = [...list].sort((a, b) => Number(b.online) - Number(a.online));
  return (
    <div className="space-y-3">
      <div className="cg-soft rounded-3xl p-3"><p className="flex items-center gap-1.5 text-sm font-semibold"><UserPlus size={15} />Add by Studify ID or email</p>
        <div className="mt-2 flex gap-2"><input className={field} type="text" placeholder="STU-… or friend@example.com" value={identifier} onChange={(e) => setIdentifier(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void add(); }} /><button type="button" className="cg-primary shrink-0" onClick={() => void add()}>Add</button></div>
        {note && <p role="status" className="mt-2 text-xs">{note}</p>}</div>
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{list.filter((m) => m.online).length} online · {list.length} total</p>
      <ul className="space-y-1">{sorted.map((m) => (
        <li key={m.id} className="flex items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-white/40"><Avatar name={m.name} size={36} online={m.online} />
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{m.name}{m.me ? " (you)" : ""}</span><span className="block truncate text-xs opacity-60">{m.online ? "Online" : m.email}</span></span>
          {m.is_owner && <span className="flex items-center gap-1 text-[11px] text-amber-600"><Crown size={12} />Owner</span>}
          {m.is_mod && !m.is_owner && <span className="flex items-center gap-1 text-[11px] text-emerald-700"><ShieldPlus size={12} />Moderator</span>}
          {chat.owner && !m.is_owner && <button type="button" title={m.is_mod ? "Remove moderator" : "Make moderator"} aria-label={m.is_mod ? `Remove ${m.name} as moderator` : `Make ${m.name} a moderator`} className="text-emerald-700" onClick={() => void api.post(`/connect/communities/${chat.id}/members/role/`, { user: m.id, mod: !m.is_mod }).then(load).catch(say)}><ShieldPlus size={15} /></button>}
          {chat.can_manage && !m.is_owner && !m.me && (chat.owner || !m.is_mod) && <button type="button" title="Remove" aria-label={`Remove ${m.name}`} className="text-red-500" onClick={() => { if (confirm(`Remove ${m.name}?`)) void api.delete(`/connect/communities/${chat.id}/members/?user=${m.id}`).then(load).catch(say); }}><UserMinus size={15} /></button>}
        </li>))}</ul>
    </div>
  );
}

function Files({ chat, msgs, say }: { chat: Chat; msgs: Msg[]; say: Say }) {
  const files = useMemo(() => msgs.filter((m) => m.file && m.kind !== "voice").reverse(), [msgs]);
  const links = useMemo(() => msgs.flatMap((m) => (m.kind === "text" ? [...m.text.matchAll(/https?:\/\/[^\s<]+[^\s<.,;:!?)"']/g)].map((x) => ({ url: x[0], by: m.sender_name, at: m.created_at })) : [])).reverse(), [msgs]);
  return (
    <div className="space-y-4">
      <section><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Notes & files ({files.length})</p>
        {files.length === 0 && <p className="text-sm opacity-60">Nothing shared yet. Use the + button in the chat to share notes, PDFs or images (up to 5 MB).</p>}
        <ul className="space-y-1.5">{files.map((m) => <li key={m.id}><button type="button" className="cg-row cg-soft" onClick={() => api.download(`/connect/communities/${chat.id}/files/${m.file!.id}/`, m.file!.name).catch(say)}><FileText size={20} className="shrink-0 text-[var(--color-primary)]" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{m.file!.name}</span><span className="text-xs opacity-60">{sizeLabel(m.file!.size)} · {m.sender_name} · {clock(m.created_at)}</span></span><Download size={15} /></button></li>)}</ul></section>
      <section><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Links ({links.length})</p>
        {links.length === 0 && <p className="text-sm opacity-60">Links shared in chat collect here.</p>}
        <ul className="space-y-1.5">{links.slice(0, 40).map((l, i) => <li key={i}><a href={l.url} target="_blank" rel="noopener noreferrer" className="cg-row cg-soft"><Link2 size={16} className="shrink-0" /><span className="min-w-0 flex-1"><span className="block truncate text-sm">{l.url.replace(/^https?:\/\//, "")}</span><span className="text-xs opacity-60">{l.by}</span></span></a></li>)}</ul></section>
    </div>
  );
}

type Post = { id: number; kind: string; title: string; body: string; author_name: string; created_at: string; comment_count: number; mine: boolean; solved: boolean };
type Cm = { id: number; body: string; author_name: string };
function Board({ chat, say }: { chat: Chat; say: Say }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [f, setF] = useState({ title: "", body: "", kind: "question" });
  const [open, setOpen] = useState<number | null>(null);
  const [cms, setCms] = useState<Cm[]>([]);
  const [cm, setCm] = useState("");
  const load = useCallback(() => api.get(`/connect/posts/?community=${chat.id}`).then((d) => setPosts(results<Post>(d))).catch(say), [chat.id, say]);
  useEffect(() => { void load(); }, [load]);
  const loadC = (id: number) => api.get(`/connect/comments/?post=${id}`).then((d) => setCms(results<Cm>(d))).catch(say);
  const report = (target_type: string, target_id: number) => { const reason = prompt("Reason: spam, abuse, copyright or other", "spam"); if (reason) api.post("/connect/reports/", { target_type, target_id, reason: reason.trim().toLowerCase() }).then(() => alert("Thanks. A moderator will review this.")).catch(say); };
  return (
    <div className="space-y-3">
      <div className="cg-soft space-y-2 rounded-3xl p-3"><p className="flex items-center gap-1.5 text-sm font-semibold"><HelpCircle size={15} />Ask the group</p>
        <div className="flex gap-1.5">{["question", "post"].map((k) => <button key={k} type="button" className="cg-chip" data-on={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{k === "question" ? "Doubt / question" : "Share a tip"}</button>)}</div>
        <input className={field} placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <textarea className={field} rows={3} placeholder="Explain your doubt or share something useful…" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
        <button type="button" className="cg-primary w-full" onClick={() => f.title.trim() && f.body.trim() && api.post("/connect/posts/", { ...f, community: chat.id }).then(() => { setF({ ...f, title: "", body: "" }); return load(); }).catch(say)}>Publish</button></div>
      {posts.length === 0 && <p className="text-sm opacity-60">No questions yet. Doubts posted here stay easy to find, unlike chat messages.</p>}
      {posts.map((p) => (
        <div key={p.id} className="cg-soft rounded-3xl p-3 text-sm">
          <p className="flex items-center gap-1.5 text-xs opacity-70">{p.kind === "question" ? "Question" : "Tip"} · {p.author_name} · {new Date(p.created_at).toLocaleDateString()}{p.solved && <span className="ml-auto flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-px font-semibold text-emerald-700"><CheckCircle2 size={12} />Solved</span>}</p>
          <p className="mt-1 font-semibold">{p.title}</p><p className="mt-1 whitespace-pre-wrap">{p.body}</p>
          <div className="mt-2 flex flex-wrap gap-3 text-xs">
            <button type="button" className="flex items-center gap-1" onClick={() => { setOpen(open === p.id ? null : p.id); void loadC(p.id); }}><MessageSquare size={13} />{p.comment_count} answers</button>
            {p.kind === "question" && p.mine && <button type="button" className="text-emerald-700" onClick={() => api.post(`/connect/posts/${p.id}/solve/`, {}).then(load).catch(say)}>{p.solved ? "Re-open" : "Mark solved"}</button>}
            <button type="button" onClick={() => report("post", p.id)}>Report</button>
            {p.mine && <button type="button" className="text-red-500" onClick={() => api.delete(`/connect/posts/${p.id}/`).then(load).catch(say)}>Delete</button>}</div>
          {open === p.id && <div className="mt-2 space-y-1.5 border-t border-white/60 pt-2">
            {cms.map((m) => <p key={m.id} className="text-xs"><strong>{m.author_name}:</strong> {m.body} <button type="button" className="underline opacity-60" onClick={() => report("comment", m.id)}>report</button></p>)}
            <div className="flex gap-2"><input className={field} placeholder="Write an answer" value={cm} onChange={(e) => setCm(e.target.value)} /><button type="button" className="cg-primary" onClick={() => cm.trim() && api.post("/connect/comments/", { post: p.id, body: cm }).then(() => { setCm(""); void loadC(p.id); return load(); }).catch(say)}>Send</button></div></div>}
        </div>))}
    </div>
  );
}

type Ev = { id: number; title: string; starts_at: string; link: string; going: number; mine_going: boolean; by: string; can_delete: boolean };
const gcal = (e: Ev) => { const f = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, ""); const s = new Date(e.starts_at); return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${f(s)}/${f(new Date(s.getTime() + 36e5))}&details=${encodeURIComponent(e.link)}`; };
function Events({ chat, say, toast }: { chat: Chat; say: Say; toast: (m: string) => void }) {
  const [list, setList] = useState<Ev[]>([]);
  const [f, setF] = useState({ title: "", when: "", link: "" });
  const load = useCallback(() => api.get(`/connect/communities/${chat.id}/events/`).then((d) => setList(results<Ev>(d))).catch(() => undefined), [chat.id]);
  useEffect(() => { void load(); }, [load]);
  async function add() {
    if (!f.title.trim() || !f.when) return;
    try { await api.post(`/connect/communities/${chat.id}/events/`, { title: f.title.trim(), starts_at: new Date(f.when).toISOString(), link: f.link.trim() }); setF({ title: "", when: "", link: "" }); toast("Session scheduled"); await load(); } catch (e) { say(e); }
  }
  return (
    <div className="space-y-3">
      <div className="cg-soft space-y-2 rounded-3xl p-3"><p className="flex items-center gap-1.5 text-sm font-semibold"><CalendarPlus size={15} />Plan a study session</p>
        <input className={field} placeholder="e.g. DBMS revision — Unit 3" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <ThemedDateTimePicker type="datetime-local" value={f.when} onChange={(when) => setF({ ...f, when })} aria-label="Study session date and time" />
        <div className="flex gap-2"><input className={field} placeholder="Meeting link (optional)" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} /><button type="button" title="Free Jitsi room" className="cg-ghost shrink-0" onClick={() => setF({ ...f, link: `https://meet.jit.si/studify-${roomId()}` })}><Video size={14} /></button></div>
        <button type="button" className="cg-primary w-full" disabled={!f.title.trim() || !f.when} onClick={() => void add()}>Schedule</button></div>
      {list.length === 0 && <p className="text-sm opacity-60">No upcoming sessions. Plan one and everyone can tap “I’m in”.</p>}
      {list.map((e) => { const d = new Date(e.starts_at); return (
        <div key={e.id} className="cg-soft flex gap-3 rounded-3xl p-3">
          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-[var(--color-primary)] text-[#fff8ed]"><span className="text-[10px] uppercase">{d.toLocaleDateString([], { month: "short" })}</span><span className="text-xl font-bold leading-none">{d.getDate()}</span></div>
          <div className="min-w-0 flex-1 text-sm"><p className="font-semibold">{e.title}</p><p className="text-xs opacity-70">{d.toLocaleDateString([], { weekday: "short" })} · {clock(e.starts_at)} · {e.going} going</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" className={e.mine_going ? "cg-primary !py-1" : "cg-ghost !py-1"} onClick={() => api.post(`/connect/communities/${chat.id}/events/${e.id}/rsvp/`, {}).then(load).catch(say)}>{e.mine_going ? <><Check size={13} />I’m in</> : "I’m in"}</button>
              <a className="cg-ghost !py-1" href={gcal(e)} target="_blank" rel="noopener noreferrer"><CalendarDays size={13} />Calendar</a>
              {e.link && <a className="cg-ghost !py-1" href={e.link} target="_blank" rel="noopener noreferrer"><Video size={13} />Join</a>}
              {e.can_delete && <button type="button" className="cg-ghost !py-1 !text-red-600" onClick={() => api.delete(`/connect/communities/${chat.id}/events/${e.id}/rsvp/`).then(load).catch(say)}>Cancel</button>}</div></div>
        </div>); })}
    </div>
  );
}

function Focus({ chat, toast, onSend }: { chat: Chat; toast: (m: string) => void; onSend: (text: string) => Promise<void> }) {
  const key = `studify_focus_${chat.id}`;
  const [mins, setMins] = useState(25);
  const [end, setEnd] = useState<number>(() => Number(localStorage.getItem(key) ?? 0));
  const [paused, setPaused] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 500); return () => window.clearInterval(t); }, []);
  const left = paused ?? Math.max(0, end - now);
  const running = end > now && paused === null;
  useEffect(() => {
    if (end && paused === null && now >= end) { localStorage.removeItem(key); setEnd(0); toast("Focus session complete. Take a short break ☕"); try { new Notification("Studify", { body: "Focus session complete. Take a short break." }); } catch { /* notifications not allowed */ } }
  }, [now, end, paused, key, toast]);
  const total = mins * 60_000;
  const pct = running || paused !== null ? 1 - left / total : 0;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0"), ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const start = () => { const e = Date.now() + (paused ?? total); localStorage.setItem(key, String(e)); setEnd(e); setPaused(null); };
  const reset = () => { localStorage.removeItem(key); setEnd(0); setPaused(null); };
  return (
    <div className="space-y-4 text-center">
      <p className="flex items-center justify-center gap-1.5 text-sm font-semibold"><Timer size={15} />Focus timer</p>
      <div className="flex justify-center gap-1.5">{[15, 25, 45, 60].map((m) => <button key={m} type="button" disabled={running} className="cg-chip" data-on={mins === m} onClick={() => { setMins(m); reset(); }}>{m} min</button>)}</div>
      <div className="relative mx-auto h-48 w-48">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90"><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(173,120,86,.18)" strokeWidth="6" /><circle cx="50" cy="50" r="44" fill="none" stroke="var(--color-primary)" strokeLinecap="round" strokeWidth="6" strokeDasharray={276.5} strokeDashoffset={276.5 * (1 - pct)} style={{ transition: "stroke-dashoffset .5s linear" }} /></svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-4xl font-bold tabular-nums">{running || paused !== null ? `${mm}:${ss}` : `${String(mins).padStart(2, "0")}:00`}</span><span className="text-xs text-[var(--color-text-muted)]">{running ? "Stay with it" : paused !== null ? "Paused" : "Ready"}</span></div>
      </div>
      <div className="flex justify-center gap-2">
        {running ? <button type="button" className="cg-ghost" onClick={() => setPaused(Math.max(0, end - Date.now()))}><Pause size={15} />Pause</button> : <button type="button" className="cg-primary" onClick={() => { start(); if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission(); }}><Play size={15} />{paused !== null ? "Resume" : "Start"}</button>}
        <button type="button" className="cg-ghost" onClick={reset}><RotateCcw size={15} />Reset</button>
      </div>
      <button type="button" className="cg-ghost w-full" onClick={() => void onSend(`🍅 Starting a ${mins}-minute focus session. Join me, phones away! (${clock(new Date().toISOString())})`).then(() => toast("Sent to the chat"))}><Users size={15} />Invite {chat.kind === "dm" ? "them" : "the group"} to focus together</button>
      <p className="text-xs text-[var(--color-text-muted)]">Study in short, quiet bursts. After each session take 5 minutes away from the screen.</p>
    </div>
  );
}
