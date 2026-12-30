import { SHOW_CALLS } from "../../config/features";
import { ArrowDown, ArrowLeft, Check, Mic, ClipboardCopy, CornerUpLeft, Download, FileText, Flag, Info, Paperclip, Pencil, Pin, Plus, Search, Send, Smile, Trash2, Video, X, BarChart3, Calendar, Phone } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../services/api";
import { supabase } from "../../services/supabase";
import Modal from "../Modal";
import { ACCEPT, MAX_MB, sizeLabel } from "../../services/files";
import GroupPanel from "./GroupPanel";
import { PollModal } from "./Dialogs";
import { VoicePlayer, mmss, useVoiceRecorder } from "./Voice";
import { Avatar, EmojiPicker, RichText, clock, dayLabel, results, roomId, tint, type Chat, type Msg, type Say } from "./shared";

const REASONS: [string, string][] = [["spam", "Spam"], ["abuse", "Abuse or bullying"], ["copyright", "Copyright"], ["other", "Something else"]];

const QUICK = ["👍", "❤️", "😂", "🙏", "🔥", "💡"];

function Thumb({ url }: { url: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let alive = true, obj = "";
    api.blob(url).then((b) => { if (alive) { obj = URL.createObjectURL(b); setSrc(obj); } }).catch(() => undefined);
    return () => { alive = false; if (obj) URL.revokeObjectURL(obj); };
  }, [url]);
  return src ? <img src={src} alt="" className="mb-1 max-h-56 rounded-xl object-cover" /> : <div className="mb-1 h-28 w-48 animate-pulse rounded-xl bg-black/10" />;
}

export default function ChatPane({ chat, onBack, onChanged, say, toast }: { chat: Chat; onBack: () => void; onChanged: () => void; say: Say; toast: (m: string) => void }) {
  const base = `/connect/communities/${chat.id}`;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState<string[]>([]);
  const [pinned, setPinned] = useState(chat.pinned);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [reply, setReply] = useState<Msg | null>(null);
  const [sending, setSending] = useState(false);
  const [emoji, setEmoji] = useState(false);
  const [plus, setPlus] = useState(false);
  const [poll, setPoll] = useState(false);
  const [info, setInfo] = useState(false);
  const [callWindow, setCallWindow] = useState<Window | null>(null);
  const [find, setFind] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [fresh, setFresh] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [editing, setEditing] = useState<Msg | null>(null);
  const [reporting, setReporting] = useState<Msg | null>(null);
  const [why, setWhy] = useState("spam");
  const [people, setPeople] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");
  const limit = useRef(100);
  const live = useRef(false);
  const room = useRef<ReturnType<NonNullable<typeof supabase>["channel"]> | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const near = useRef(true);
  const prev = useRef({ n: 0, last: "" });
  const typedAt = useRef(0);
  const name = chat.display_name;

  const load = useCallback(() => api.get<{ results: Msg[]; typing: string[]; pinned: Chat["pinned"]; has_more: boolean }>(`${base}/messages/?limit=${limit.current}`).then((d) => {
    const list = results<Msg>(d);
    setMsgs(list); setTyping(d?.typing ?? []); setPinned(d?.pinned ?? null); setHasMore(Boolean(d?.has_more)); setLoaded(true);
    const last = list[list.length - 1];
    if (last && !last.mine) setAnnounce(`${last.sender_name}: ${last.text || last.file?.name || "sent something"}`);
  }).catch(() => undefined), [base]);

  // Instant delivery when Supabase Realtime is set up: a tiny "something changed" ping per chat. Polling stays as the safety net.
  useEffect(() => {
    if (!supabase) return;
    const ch = supabase.channel(`studify-chat-${chat.id}`, { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "ping" }, () => void load()).subscribe((st) => { live.current = st === "SUBSCRIBED"; });
    room.current = ch;
    return () => { live.current = false; room.current = null; void supabase?.removeChannel(ch); };
  }, [chat.id, load]);
  const ping = () => { void room.current?.send({ type: "broadcast", event: "ping", payload: {} }); };

  const older = () => { limit.current += 100; void load(); };

  useEffect(() => {
    void load();
    let tick = 0;
    const t = window.setInterval(() => { tick += 1; if (!document.hidden && (!live.current || tick % 4 === 0)) void load(); }, 3000);
    const vis = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", vis);
    return () => { window.clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [load]);

  useEffect(() => {
    const last = msgs[msgs.length - 1];
    const added = msgs.length - prev.current.n;
    if (last && (last.id !== prev.current.last || prev.current.n === 0)) {
      if (near.current || last.mine || prev.current.n === 0) box.current?.scrollTo({ top: box.current.scrollHeight, behavior: prev.current.n === 0 ? "auto" : "smooth" });
      else if (added > 0) setFresh((n) => n + added);
    }
    prev.current = { n: msgs.length, last: last?.id ?? "" };
  }, [msgs]);

  function onScroll() {
    const el = box.current; if (!el) return;
    near.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
    setAtBottom(near.current); if (near.current) setFresh(0);
  }
  const toBottom = () => box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });

  async function send(over?: { text: string; kind?: "call" }) {
    const body = over?.text ?? text.trim();
    if (sending || (!body && !file)) return;
    setSending(true);
    const snapshot = { text, file, reply };
    if (editing && !over) {
      try { await api.patch(`${base}/messages/${editing.id}/`, { text: body }); setEditing(null); setText(""); if (area.current) area.current.style.height = "auto"; await load(); ping(); } catch (e) { say(e); }
      setSending(false); return;
    }
    try {
      const fd = new FormData();
      fd.append("text", body);
      if (over?.kind) fd.append("kind", over.kind);
      if (reply) fd.append("reply_to", reply.id);
      if (file && !over) fd.append("file", file);
      if (!over) { setText(""); setFile(null); }
      setReply(null);
      if (area.current) area.current.style.height = "auto";
      await api.upload(`${base}/messages/`, fd);
      near.current = true; await load(); ping(); onChanged();
    } catch (e) { if (!over) { setText(snapshot.text); setFile(snapshot.file); } setReply(snapshot.reply); say(e); }
    setSending(false);
  }

  const mention = /(?:^|\s)@(\w*)$/.exec(text)?.[1];
  const matches = mention === undefined ? [] : people.filter((n) => n.toLowerCase().startsWith(mention.toLowerCase())).slice(0, 5);
  async function sendVoice(f: File, seconds: number) {
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("text", ""); fd.append("kind", "voice"); fd.append("duration", String(seconds)); fd.append("file", f);
      if (reply) fd.append("reply_to", reply.id);
      setReply(null);
      await api.upload(`${base}/messages/`, fd);
      near.current = true; await load(); ping(); onChanged();
    } catch (e) { say(e); }
    setSending(false);
  }
  const voice = useVoiceRecorder((f, s) => void sendVoice(f, s), say);

  function typed(v: string) {
    setText(v);
    if (chat.kind === "group" && /(?:^|\s)@\w*$/.test(v) && people.length === 0) void api.get(`${base}/members/`).then((d) => setPeople(results<{ name: string }>(d).map((m) => m.name.split(" ")[0]))).catch(() => undefined);
    if (area.current) { area.current.style.height = "auto"; area.current.style.height = `${Math.min(area.current.scrollHeight, 140)}px`; }
    if (v && Date.now() - typedAt.current > 3000) { typedAt.current = Date.now(); void api.post(`${base}/typing/`, {}).catch(() => undefined); }
  }
  function take(f?: File | null) {
    if (!f) return;
    if (f.size > MAX_MB * 1_000_000) say(new Error(`That file is over ${MAX_MB} MB.`)); else setFile(f);
  }
  const react = (m: Msg, e: string) => { setActive(null); void api.post(`${base}/messages/${m.id}/react/`, { emoji: e }).then(() => { void load(); ping(); }).catch(say); };
  const del = (m: Msg) => { setActive(null); if (confirm("Delete this message for everyone?")) void api.delete(`${base}/messages/${m.id}/`).then(() => { void load(); ping(); onChanged(); }).catch(say); };
  const pin = (m: Msg | null) => { setActive(null); void api.post(`${base}/pin/`, { message_id: m?.id ?? null }).then(load).catch(say); };
  const copy = (t: string) => { void navigator.clipboard?.writeText(t).then(() => toast("Copied")).catch(() => undefined); };
  const vote = (m: Msg, option: number) => void api.post(`${base}/polls/${m.id}/vote/`, { option }).then(load).catch(say);
  function startCall(voice: boolean) {
    const url = `https://meet.jit.si/studify-${roomId()}${voice ? "#config.startAudioOnly=true&config.startWithVideoMuted=true" : ""}`;
    const win = window.open(url, "_blank");
    if (win) win.opener = null; // the call page must not control Studify
    setCallWindow(win);
    void send({ text: url, kind: "call" });
  }
  const endCall = () => { callWindow?.close(); setCallWindow(null); };
  const startEdit = (m: Msg) => { setActive(null); setReply(null); setEditing(m); setText(m.text); window.setTimeout(() => area.current?.focus(), 30); };
  const submitReport = () => { if (!reporting) return; void api.post(`${base}/messages/${reporting.id}/report/`, { reason: why }).then(() => { setReporting(null); toast("Reported. A moderator will review it."); }).catch(say); };
  const jump = (id: string) => { setFind(null); window.setTimeout(() => document.getElementById(`m-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60); };

  const shown = find ? msgs.filter((m) => (m.text + (m.file?.name ?? "") + (m.poll?.question ?? "")).toLowerCase().includes(find.toLowerCase())) : msgs;
  const canManage = chat.can_manage;
  const sub = typing.length ? <span className="text-[var(--color-primary)]">{typing.join(", ")} typing<span className="cg-dots ml-1"><span /><span /><span /></span></span>
    : chat.kind === "dm" ? (chat.peer?.online ? "Online" : "Offline") : `${chat.members} member${chat.members === 1 ? "" : "s"}${chat.category ? ` · ${chat.category}` : ""}`;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files?.[0]); }}>
      <header className="flex items-center gap-3 border-b border-white/50 bg-white/25 px-3 py-2.5 backdrop-blur-xl">
        <button type="button" aria-label="Back to chats" className="cg-icon-btn min-[821px]:hidden" onClick={onBack}><ArrowLeft size={18} /></button>
        <button type="button" onClick={() => setInfo(true)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Avatar name={name} emoji={chat.emoji} group={chat.kind === "group"} photo={chat.has_photo ? { chatId: chat.id, v: chat.photo_v } : null} online={chat.kind === "dm" ? chat.peer?.online : undefined} size={42} />
          <span className="min-w-0"><span className="block truncate text-[15px] font-semibold text-[var(--color-text)]">{name}</span><span className="block truncate text-xs text-[var(--color-text-muted)]">{sub}</span></span>
        </button>
        <button type="button" title="Search in chat" aria-label="Search in chat" className="cg-icon-btn" onClick={() => setFind(find === null ? "" : null)}><Search size={17} /></button>
        {SHOW_CALLS && <button type="button" title="Start a free study call" aria-label="Start a video call" className="cg-icon-btn" onClick={() => startCall(false)}><Video size={18} /></button>}
        {SHOW_CALLS && <button type="button" title="Start a voice call" aria-label="Start a voice call" className="cg-icon-btn" onClick={() => startCall(true)}><Phone size={17} /></button>}
        <button type="button" title="Details" aria-label="Chat details" className="cg-icon-btn max-sm:hidden" onClick={() => setInfo(true)}><Info size={18} /></button>
      </header>
      {callWindow && <div role="status" className="flex items-center justify-between gap-2 bg-emerald-50 px-4 py-2 text-xs text-emerald-900"><span>Call opened in another tab</span><button type="button" onClick={endCall} className="rounded-full bg-red-600 px-4 py-1.5 font-semibold text-white">End call</button></div>}
      {find !== null && <div className="flex items-center gap-2 border-b border-white/50 bg-white/30 px-3 py-2"><Search size={15} className="opacity-60" /><input autoFocus value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search messages" className="cg-f min-w-0 flex-1 rounded-full border px-3 py-1.5 text-sm" /><button type="button" aria-label="Close search" className="cg-icon-btn !h-8 !w-8" onClick={() => setFind(null)}><X size={15} /></button></div>}
      {pinned && <button type="button" onClick={() => jump(pinned.id)} className="flex items-center gap-2 border-b border-white/50 bg-amber-100/40 px-4 py-1.5 text-left text-xs backdrop-blur-md"><Pin size={13} className="shrink-0 text-amber-700" /><span className="min-w-0 flex-1 truncate"><strong className="text-amber-800">Pinned by {pinned.by}:</strong> {pinned.text}</span></button>}

      <div ref={box} onScroll={onScroll} onClick={() => { setActive(null); setEmoji(false); setPlus(false); }} className="cg-scroll relative flex-1 space-y-1 overflow-y-auto px-3 py-3 sm:px-5" role="log" aria-label="Messages">
        {hasMore && !find && <button type="button" className="cg-chip mx-auto block" onClick={older}>Load older messages</button>}
        {!loaded && <div className="space-y-3 py-6">{[60, 40, 70].map((w, i) => <div key={i} className={`h-10 animate-pulse rounded-2xl bg-white/50 ${i % 2 ? "ml-auto" : ""}`} style={{ width: `${w}%` }} />)}</div>}
        {loaded && msgs.length === 0 && <div className="mx-auto mt-16 max-w-xs rounded-3xl bg-white/40 p-6 text-center backdrop-blur"><p className="text-4xl">👋</p><p className="mt-2 text-sm font-semibold">Say hello to {chat.kind === "dm" ? name : "the group"}</p><p className="mt-1 text-xs text-[var(--color-text-muted)]">Share notes, ask doubts, plan revision. Tip: wrap code in triple backticks.</p></div>}
        {shown.map((m, i) => {
          const p = shown[i - 1];
          const newDay = !p || new Date(p.created_at).toDateString() !== new Date(m.created_at).toDateString();
          const first = newDay || p.sender_id !== m.sender_id || p.kind === "call";
          const [c1, c2] = tint(m.sender_name);
          return (
            <div key={m.id} id={`m-${m.id}`}>
              {newDay && <div className="cg-day">{dayLabel(m.created_at)}</div>}
              <div className={`group flex ${m.mine ? "justify-end" : "justify-start"} ${first ? "mt-2" : ""}`}>
                <div className="relative max-w-full rounded-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]" tabIndex={0} role="group" aria-label={`${m.mine ? "You" : m.sender_name}, ${clock(m.created_at)}`} onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) setActive(active === m.id ? null : m.id); if (e.key === "Escape") setActive(null); }} onClick={(e) => { e.stopPropagation(); setActive(active === m.id ? null : m.id); }}>
                  <div className={`absolute -top-9 z-20 flex items-center gap-0.5 rounded-full border border-white/70 bg-white/85 px-1.5 py-1 shadow-lg backdrop-blur-xl transition ${m.mine ? "right-0" : "left-0"} ${active === m.id ? "opacity-100" : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"}`} onClick={(e) => e.stopPropagation()}>
                    {QUICK.map((e) => <button key={e} type="button" aria-label={`React ${e}`} onClick={() => react(m, e)} className="rounded-full px-1 text-base transition hover:scale-125">{e}</button>)}
                    <span className="mx-0.5 h-4 w-px bg-black/10" />
                    <button type="button" title="Reply" aria-label="Reply" className="cg-icon-btn !h-7 !w-7" onClick={() => { setReply(m); setActive(null); area.current?.focus(); }}><CornerUpLeft size={14} /></button>
                    {m.mine && m.kind === "text" && m.text && <button type="button" title="Edit" aria-label="Edit message" className="cg-icon-btn !h-7 !w-7" onClick={() => startEdit(m)}><Pencil size={14} /></button>}
                    {!m.mine && <button type="button" title="Report" aria-label="Report message" className="cg-icon-btn !h-7 !w-7" onClick={() => { setActive(null); setWhy("spam"); setReporting(m); }}><Flag size={14} /></button>}
                    {m.text && <button type="button" title="Copy" aria-label="Copy message" className="cg-icon-btn !h-7 !w-7" onClick={() => { copy(m.text); setActive(null); }}><ClipboardCopy size={14} /></button>}
                    {canManage && <button type="button" title={pinned?.id === m.id ? "Unpin" : "Pin"} aria-label="Pin message" className="cg-icon-btn !h-7 !w-7" onClick={() => pin(pinned?.id === m.id ? null : m)}><Pin size={14} /></button>}
                    {(m.mine || canManage) && <button type="button" title="Delete" aria-label="Delete message" className="cg-icon-btn !h-7 !w-7 hover:!text-red-600" onClick={() => del(m)}><Trash2 size={14} /></button>}
                  </div>
                  <div className={m.mine ? "cg-out" : "cg-in"}>
                    {!m.mine && first && chat.kind === "group" && <p className="mb-0.5 text-[11px] font-semibold" style={{ color: c2, filter: "brightness(.78)" }}><span className="mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: c1 }} />{m.sender_name}</p>}
                    {m.reply && <button type="button" onClick={(e) => { e.stopPropagation(); jump(m.reply!.id); }} className={`mb-1 block w-full rounded-xl border-l-4 px-2 py-1 text-left text-xs ${m.mine ? "border-white/70 bg-white/15" : "border-[var(--color-primary)] bg-black/5"}`}><strong className="block">{m.reply.name}</strong><span className="line-clamp-2 opacity-80">{m.reply.text}</span></button>}
                    {m.kind === "call" && (
                      <a href={m.text} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${m.mine ? "bg-white/20" : "bg-[var(--color-primary)]/10"}`}>
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-white"><Video size={18} /></span>
                        <span><span className="block font-semibold">{m.text.includes("startAudioOnly") ? "Voice call" : "Video call"}</span><span className="text-xs opacity-75">{m.mine ? "You started a call · tap to rejoin" : `${m.sender_name} started a call · tap to join`}</span></span>
                      </a>)}
                    {m.kind === "voice" && m.file && <VoicePlayer url={`${base}/files/${m.file.id}/`} seconds={m.duration ?? 0} mine={m.mine} onError={say} />}
                    {m.file && m.kind !== "voice" && (
                      <div className="mb-1">
                        {m.file.content_type.startsWith("image/") && <Thumb url={`${base}/files/${m.file.id}/`} />}
                        <button type="button" onClick={(e) => { e.stopPropagation(); api.download(`${base}/files/${m.file!.id}/`, m.file!.name).catch(say); }} className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs ${m.mine ? "bg-white/15" : "bg-black/5"}`}>
                          <FileText size={18} className="shrink-0" /><span className="min-w-0 flex-1 truncate font-medium">{m.file.name}<span className="block font-normal opacity-60">{sizeLabel(m.file.size)}</span></span><Download size={15} /></button>
                      </div>)}
                    {m.kind === "poll" && m.poll && (
                      <div className="w-72 max-w-full space-y-1.5 py-1" onClick={(e) => e.stopPropagation()}>
                        <p className="flex items-center gap-1.5 font-semibold"><BarChart3 size={15} />{m.poll.question}</p>
                        {m.poll.options.map((o, k) => {
                          const pct = m.poll!.total ? Math.round((o.votes / m.poll!.total) * 100) : 0;
                          return <button key={k} type="button" onClick={() => vote(m, k)} className={`relative block w-full overflow-hidden rounded-xl border bg-white/85 px-3 py-1.5 text-left text-xs text-[var(--color-text)] ${m.poll!.my_vote === k ? "border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]" : "border-black/10"}`}>
                            <span className="absolute inset-y-0 left-0 bg-[var(--color-primary)]/20 transition-all duration-700" style={{ width: `${pct}%` }} />
                            <span className="relative flex items-center justify-between gap-2"><span className="flex items-center gap-1">{m.poll!.my_vote === k && <Check size={12} />}{o.text}</span><span className="whitespace-nowrap opacity-70">{o.votes} · {pct}%</span></span></button>;
                        })}
                        <p className="text-[10px] opacity-60">{m.poll.total} vote{m.poll.total === 1 ? "" : "s"} · tap to vote or change</p>
                      </div>)}
                    {m.kind !== "call" && m.kind !== "voice" && m.text && <RichText text={m.text} onCopy={copy} />}
                    <p className="mt-0.5 whitespace-nowrap text-right text-[10px] opacity-60">{m.edited && "edited · "}{clock(m.created_at)}</p>
                    {m.reactions.length > 0 && <div className={`-mb-4 mt-1 flex flex-wrap gap-1 ${m.mine ? "justify-end" : ""}`}>{m.reactions.map((r) => <button key={r.emoji} type="button" onClick={(e) => { e.stopPropagation(); react(m, r.emoji); }} className={`rounded-full border px-1.5 py-px text-xs shadow-sm backdrop-blur ${r.mine ? "border-[var(--color-primary)] bg-white" : "border-white/80 bg-white/90"} text-[var(--color-text)]`}>{r.emoji} {r.count}</button>)}</div>}
                  </div>
                  {m.reactions.length > 0 && <div className="h-3" />}
                </div>
              </div>
            </div>);
        })}
        {find !== null && shown.length === 0 && <p className="py-10 text-center text-xs opacity-60">No messages match “{find}”.</p>}
      </div>

      <p className="sr-only" aria-live="polite">{announce}</p>
      {!atBottom && <button type="button" onClick={toBottom} className="cg absolute bottom-24 right-5 z-10 flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-[var(--color-primary)]"><ArrowDown size={14} />{fresh ? `${fresh} new` : "Latest"}</button>}

      <div className="cg-composer border-t border-white/50 bg-white/25 p-2.5 backdrop-blur-xl">
        {editing && <div className="mb-2 flex items-center gap-2 rounded-2xl border-l-4 border-amber-500 bg-amber-50/70 px-3 py-1.5 text-xs"><Pencil size={14} className="text-amber-700" /><span className="min-w-0 flex-1 truncate"><strong>Editing message</strong> · press Enter to save</span><button type="button" aria-label="Cancel editing" onClick={() => { setEditing(null); setText(""); }}><X size={14} /></button></div>}
        {matches.length > 0 && <div className="cg mb-2 flex flex-wrap gap-1 rounded-2xl p-1.5" role="listbox" aria-label="Mention a member">{matches.map((n) => <button key={n} type="button" role="option" aria-selected="false" className="cg-chip" onClick={() => { setText(text.replace(/@\w*$/, `@${n} `)); area.current?.focus(); }}>@{n}</button>)}</div>}
        {reply && <div className="mb-2 flex items-center gap-2 rounded-2xl border-l-4 border-[var(--color-primary)] bg-white/50 px-3 py-1.5 text-xs"><CornerUpLeft size={14} className="text-[var(--color-primary)]" /><span className="min-w-0 flex-1 truncate"><strong>{reply.mine ? "You" : reply.sender_name}</strong> · {reply.text || reply.file?.name || "Poll"}</span><button type="button" aria-label="Cancel reply" onClick={() => setReply(null)}><X size={14} /></button></div>}
        {file && <div className="mb-2 flex items-center gap-2 rounded-2xl bg-white/50 px-3 py-1.5 text-xs"><FileText size={14} /><span className="min-w-0 flex-1 truncate">{file.name} · {sizeLabel(file.size)}</span><button type="button" aria-label="Remove attachment" onClick={() => setFile(null)}><X size={14} /></button></div>}
        {voice.on && <div className="flex items-center gap-3 rounded-full border border-red-200/70 bg-red-50/60 px-4 py-2 backdrop-blur" role="status" aria-live="polite">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" /><span className="text-sm font-semibold tabular-nums text-red-700">Recording {mmss(voice.secs)}</span><span className="hidden flex-1 text-xs text-red-700/70 sm:block">Tap send when you are done</span><span className="flex-1 sm:hidden" />
          <button type="button" aria-label="Discard recording" className="cg-icon-btn !text-red-600" onClick={voice.cancel}><Trash2 size={17} /></button>
          <button type="button" aria-label="Send voice note" className="cg-primary !h-10 !w-10 !p-0" onClick={voice.finish}><Send size={16} /></button>
        </div>}
        <div className={`relative flex items-end gap-1.5 ${voice.on ? "hidden" : ""}`}>
          {emoji && <div className="absolute bottom-12 left-0 z-30" onClick={(e) => e.stopPropagation()}><EmojiPicker onPick={(e) => { setText((t) => t + e); area.current?.focus(); }} /></div>}
          {plus && <div className="cg absolute bottom-12 left-10 z-30 w-52 rounded-2xl p-1.5 text-sm" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="cg-row !py-2" onClick={() => { setPlus(false); pick.current?.click(); }}><Paperclip size={16} />Share a file / notes</button>
            <button type="button" className="cg-row !py-2" onClick={() => { setPlus(false); setPoll(true); }}><BarChart3 size={16} />Create a poll</button>
            {SHOW_CALLS && <button type="button" className="cg-row !py-2" onClick={() => { setPlus(false); startCall(false); }}><Video size={16} />Start video call</button>}
            <button type="button" className="cg-row !py-2" onClick={() => { setPlus(false); setInfo(true); }}><Calendar size={16} />Plan a session</button>
          </div>}
          <button type="button" aria-label="Emoji" className="cg-icon-btn" onClick={(e) => { e.stopPropagation(); setEmoji(!emoji); setPlus(false); }}><Smile size={20} /></button>
          <button type="button" aria-label="More" className="cg-icon-btn" onClick={(e) => { e.stopPropagation(); setPlus(!plus); setEmoji(false); }}><Plus size={20} /></button>
          <input ref={pick} type="file" hidden accept={ACCEPT} onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
          <textarea ref={area} rows={1} value={text} onChange={(e) => typed(e.target.value)} placeholder={editing ? "Edit your message" : "Type a message"} aria-label="Message"
            onPaste={(e) => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); take(f); } }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }}
            className="cg-f max-h-36 min-h-10 flex-1 resize-none rounded-3xl border px-4 py-2.5 text-sm" />
          {voice.supported && !text.trim() && !file && !editing
            ? <button type="button" aria-label="Record a voice note" disabled={sending} onClick={() => void voice.start()} className="cg-primary !h-10 !w-10 !p-0"><Mic size={17} /></button>
            : <button type="button" aria-label="Send" disabled={sending || (!text.trim() && !file)} onClick={() => void send()} className="cg-primary !h-10 !w-10 !p-0"><Send size={16} /></button>}
        </div>
      </div>

      <Modal open={reporting !== null} onClose={() => setReporting(null)} title="Report this message" description="A moderator will read it. The sender is not told who reported.">
        <div className="space-y-3">
          <p className="line-clamp-3 rounded-2xl bg-black/5 px-3 py-2 text-xs">{reporting?.sender_name}: {reporting?.text || reporting?.file?.name || "Poll"}</p>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Reason">{REASONS.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={why === v} className="cg-chip" data-on={why === v} onClick={() => setWhy(v)}>{l}</button>)}</div>
          <div className="flex justify-end gap-2"><button type="button" className="cg-ghost" onClick={() => setReporting(null)}>Cancel</button><button type="button" className="cg-primary" onClick={submitReport}>Send report</button></div>
        </div>
      </Modal>
      <PollModal open={poll} onClose={() => setPoll(false)} base={base} say={say} done={() => { setPoll(false); void load(); ping(); onChanged(); }} />
      {info && <GroupPanel chat={chat} msgs={msgs} onClose={() => setInfo(false)} say={say} toast={toast} onChanged={onChanged} onBackToList={onBack} onSend={(t) => send({ text: t })} />}
    </div>
  );
}
