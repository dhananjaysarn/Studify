import { Check, Hash, Link2, MessageSquarePlus, Plus, Search, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api } from "../../services/api";
import { BellOff } from "lucide-react";
import { Avatar, listTime, mutedChats, results, type Chat, type Say } from "./shared";

export default function ChatList({ chats, loaded, activeId, onOpen, onNewGroup, onNewChat, onJoinCode, say, refresh }: {
  chats: Chat[]; loaded: boolean; activeId: number | null; onOpen: (id: number) => void; onNewGroup: () => void; onNewChat: () => void; onJoinCode: () => void; say: Say; refresh: () => void;
}) {
  const [mode, setMode] = useState<"chats" | "discover">("chats");
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const [cat, setCat] = useState("All");
  const [found, setFound] = useState<Chat[]>([]);

  useEffect(() => { if (activeId) setMode("chats"); }, [activeId]);
  useEffect(() => {
    if (mode !== "discover") return;
    let alive = true;
    const t = window.setTimeout(() => { api.get(`/connect/communities/?page_size=50&q=${encodeURIComponent(q)}`).then((d) => { if (alive) setFound(results<Chat>(d).filter((c) => c.kind === "group")); }).catch(say); }, 220);
    return () => { alive = false; window.clearTimeout(t); };
  }, [mode, q, say]);

  const mine = useMemo(() => chats.filter((c) => (c.display_name + " " + (c.last?.text ?? "")).toLowerCase().includes(q.toLowerCase())).sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? "")), [chats, q]);
  const cats = useMemo(() => ["All", ...Array.from(new Set(found.map((c) => c.category)))], [found]);
  const joinedIds = new Set(chats.map((c) => c.id));
  const shownFound = found.filter((c) => cat === "All" || c.category === cat);
  const muted = mutedChats();
  const totalUnread = chats.reduce((n, c) => n + (muted.includes(c.id) ? 0 : c.unread), 0);

  async function join(c: Chat) {
    try { await api.post(`/connect/communities/${c.id}/join/`, {}); refresh(); setMode("chats"); onOpen(c.id); } catch (e) { say(e); }
  }

  return (
    <aside className="cg-side" onClick={() => setMenu(false)}>
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <div><h2 className="text-lg font-bold tracking-tight">Chats</h2><p className="text-xs text-[var(--color-text-muted)]">{totalUnread ? `${totalUnread} unread` : "All caught up"}</p></div>
        <div className="relative">
          <button type="button" aria-label="New chat or group" className="cg-primary !h-10 !w-10 !p-0" onClick={(e) => { e.stopPropagation(); setMenu(!menu); }}><Plus size={18} /></button>
          {menu && <div className="cg absolute right-0 top-12 z-30 w-56 rounded-2xl p-1.5 text-sm" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="cg-row !py-2" onClick={() => { setMenu(false); onNewChat(); }}><MessageSquarePlus size={16} />New private chat</button>
            <button type="button" className="cg-row !py-2" onClick={() => { setMenu(false); onNewGroup(); }}><Users size={16} />New study group</button>
            <button type="button" className="cg-row !py-2" onClick={() => { setMenu(false); onJoinCode(); }}><Link2 size={16} />Join with invite</button>
          </div>}
        </div>
      </div>
      <div className="px-4 pb-2"><div className="relative"><Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={mode === "chats" ? "Search chats" : "Search groups by name or subject"} aria-label="Search" className="cg-f cg-ico w-full rounded-full border py-2 pl-9 pr-3 text-sm" /></div></div>
      <div className="flex gap-1.5 px-4 pb-2"><button type="button" className="cg-chip" data-on={mode === "chats"} onClick={() => setMode("chats")}>My chats</button><button type="button" className="cg-chip" data-on={mode === "discover"} onClick={() => setMode("discover")}>Discover groups</button></div>
      {mode === "discover" && <div className="cg-scroll flex gap-1.5 overflow-x-auto px-4 pb-2">{cats.map((c) => <button key={c} type="button" className="cg-chip shrink-0" data-on={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>}

      <div className="cg-scroll min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {mode === "chats" && !loaded && [0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-3 p-2"><div className="h-11 w-11 animate-pulse rounded-full bg-white/60" /><div className="flex-1 space-y-2"><div className="h-3 w-1/2 animate-pulse rounded bg-white/60" /><div className="h-3 w-3/4 animate-pulse rounded bg-white/40" /></div></div>)}
        {mode === "chats" && loaded && mine.length === 0 && <div className="mx-3 mt-8 rounded-3xl bg-white/35 p-5 text-center"><p className="text-3xl">🌿</p><p className="mt-2 text-sm font-semibold">{q ? "No chats match" : "No chats yet"}</p><p className="mt-1 text-xs text-[var(--color-text-muted)]">{q ? "Try another word." : "Create a study group, message a classmate or discover groups other students started."}</p>{!q && <button type="button" className="cg-primary mt-3" onClick={() => setMode("discover")}>Discover groups</button>}</div>}
        {mode === "chats" && mine.map((c) => (
          <button key={c.id} type="button" className="cg-row" data-active={activeId === c.id} onClick={() => onOpen(c.id)}>
            <Avatar name={c.display_name} emoji={c.emoji} group={c.kind === "group"} photo={c.has_photo ? { chatId: c.id, v: c.photo_v } : null} online={c.kind === "dm" ? c.peer?.online : undefined} />
            <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><span className="truncate text-sm font-semibold">{c.display_name}</span>{c.last && <span className={`shrink-0 text-[11px] ${c.unread ? "font-semibold text-[var(--color-primary)]" : "text-[var(--color-text-muted)]"}`}>{listTime(c.last.at)}</span>}</span>
              <span className="flex items-center justify-between gap-1.5"><span className="truncate text-xs text-[var(--color-text-muted)]">{c.last ? `${c.last.mine ? "You: " : c.kind === "group" ? `${c.last.sender_name.split(" ")[0]}: ` : ""}${c.last.text}` : c.description || "No messages yet"}</span>
                {muted.includes(c.id) && <BellOff size={12} className="shrink-0 opacity-50" aria-label="Muted" />}{c.unread > 0 && <span aria-label={`${c.unread} unread${c.mention ? ", you were mentioned" : ""}`} className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white ${muted.includes(c.id) ? "bg-stone-400" : "bg-[var(--color-primary)]"}`}>{c.mention ? "@" : c.unread > 99 ? "99+" : c.unread}</span>}</span></span>
          </button>))}
        {mode === "discover" && shownFound.length === 0 && <p className="px-4 py-8 text-center text-sm text-[var(--color-text-muted)]">{q ? "No group found. Start it yourself!" : "No groups yet. Be the first to create one."}</p>}
        {mode === "discover" && shownFound.map((c) => (
          <div key={c.id} className="cg-row">
            <Avatar name={c.name} emoji={c.emoji} group photo={c.has_photo ? { chatId: c.id, v: c.photo_v } : null} />
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{c.name}</span><span className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]"><Hash size={11} />{c.category} · {c.members} member{c.members === 1 ? "" : "s"}</span>{c.description && <span className="line-clamp-1 text-xs opacity-70">{c.description}</span>}</span>
            {joinedIds.has(c.id) ? <button type="button" className="cg-ghost !px-3 !py-1" onClick={() => { setMode("chats"); onOpen(c.id); }}><Check size={13} />Open</button> : <button type="button" className="cg-primary !px-3 !py-1" onClick={() => void join(c)}>Join</button>}
          </div>))}
      </div>
    </aside>
  );
}
