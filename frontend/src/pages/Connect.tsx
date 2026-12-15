import { BellRing, BellOff, BookOpen, MessageCircle, ShieldCheck, UserRound, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageAICard from "../components/PageAICard";
import ChatList from "../components/connect/ChatList";
import ChatPane from "../components/connect/ChatPane";
import { JoinCodeModal, NewChatModal, NewGroupModal } from "../components/connect/Dialogs";
import { Library, Links } from "../components/connect/Library";
import Moderation from "../components/connect/Moderation";
import { useAppContext } from "../context/AppContext";
import { errText, mutedChats, results, syncMuted, type Chat } from "../components/connect/shared";
import { api } from "../services/api";
import { disablePush, enablePush, pushState, type PushState } from "../services/push";

type Tab = "chats" | "library" | "links" | "mod";

/** A soft two-note chime (Web Audio, no file needed). */
function chime() {
  try {
    const ctx = new AudioContext();
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.12;
      o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.4);
    });
    window.setTimeout(() => void ctx.close(), 800);
  } catch { /* audio not available */ }
}

export default function Connect() {
  const { currentUser } = useAppContext();
  const isMod = ["moderator", "admin", "super_admin"].includes(currentUser?.role ?? "");
  const [tab, setTab] = useState<Tab>("chats");
  const [msg, setMsg] = useState("");
  const [toastText, setToastText] = useState("");
  const [chats, setChats] = useState<Chat[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [dlg, setDlg] = useState<"group" | "chat" | "join" | null>(null);
  const [params, setParams] = useSearchParams();
  const [code] = useState(() => params.get("join") ?? "");
  const seenUnread = useRef(-1);
  const ok = api.isConfigured;
  const [alerts, setAlerts] = useState<PushState>("unsupported");
  useEffect(() => { if (ok) void pushState().then(setAlerts); }, [ok]);
  const flipAlerts = () => void (alerts === "on" ? disablePush() : enablePush()).then((s) => { setAlerts(s); toast(s === "on" ? "Alerts on. You will hear about new messages even when Studify is closed." : s === "blocked" ? "Notifications are blocked for this site in your browser settings." : "Alerts off"); }).catch(say);

  const say = useCallback((e: unknown) => setMsg(errText(e)), []);
  const toastTimer = useRef(0);
  const toast = useCallback((m: string) => { setToastText(m); window.clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToastText(""), 2400); }, []);
  const refresh = useCallback(() => api.get("/connect/communities/?mine=1&page_size=50").then((d) => { const list = results<Chat>(d); syncMuted(list); setChats(list); setLoaded(true); }).catch(() => setLoaded(true)), []);

  useEffect(() => {
    if (!ok) return;
    void refresh();
    const t = window.setInterval(() => { if (!document.hidden) void refresh(); }, 6000);
    return () => window.clearInterval(t);
  }, [ok, refresh]);

  useEffect(() => { if (code) { setDlg("join"); params.delete("join"); setParams(params, { replace: true }); } }, [code, params, setParams]);

  // New-message alerts: tab title badge, soft chime, and a browser notification when the tab is in the background.
  const muted = mutedChats();
  const unread = chats.reduce((n, c) => n + (muted.includes(c.id) || (c.id === active && !document.hidden) ? 0 : c.unread), 0);
  useEffect(() => {
    document.title = unread ? `(${unread}) Connect — Studify` : "Connect — Studify";
    if (seenUnread.current >= 0 && unread > seenUnread.current) {
      chime();
      const latest = [...chats].filter((c) => c.unread && c.last && !muted.includes(c.id)).sort((a, b) => b.last!.at.localeCompare(a.last!.at))[0];
      if (document.hidden && latest && "Notification" in window && Notification.permission === "granted") {
        try { new Notification(latest.display_name, { body: `${latest.last!.sender_name}: ${latest.last!.text}`.slice(0, 120) }); } catch { /* ignore */ }
      }
    }
    seenUnread.current = unread;
  }, [unread, chats]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { document.title = "Connect — Studify"; }, []);

  const current = chats.find((c) => c.id === active) ?? null;
  const open = (id: number) => { setActive(id); setDlg(null); void refresh(); if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission(); };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-[var(--color-primary)]"><Users size={14} />Connect</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Learn together, calmly</h1>
          <p className="mt-0.5 text-sm text-[var(--color-text-secondary)]">Chat with classmates, share notes, plan study sessions and ask doubts.</p>
        </div>
        <nav className="flex gap-1.5" aria-label="Connect sections">
          {([["chats", "Chats", MessageCircle], ["library", "Study material", BookOpen], ["links", "My links", UserRound], ...(isMod ? [["mod", "Moderation", ShieldCheck] as const] : [])] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" className="cg-chip inline-flex items-center gap-1.5 !px-3.5 !py-1.5 !text-[13px]" data-on={tab === id} onClick={() => setTab(id)}><Icon size={14} />{label}{id === "chats" && unread > 0 && <span className="rounded-full bg-white px-1.5 text-[10px] font-bold text-[var(--color-primary)]">{unread}</span>}</button>))}
        </nav>
      </header>

      {ok && tab === "chats" && (alerts === "off" || alerts === "on" || alerts === "blocked") && (
        <div className="-mt-2 flex justify-end"><button type="button" className="cg-chip inline-flex items-center gap-1.5" data-on={alerts === "on"} aria-pressed={alerts === "on"} onClick={flipAlerts}>{alerts === "on" ? <BellRing size={13} /> : <BellOff size={13} />}{alerts === "on" ? "Alerts on when closed" : "Get alerts when Studify is closed"}</button></div>)}
      {msg && <p role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-red-200/70 bg-red-50/60 px-4 py-2.5 text-sm text-red-700 backdrop-blur"><span>{msg}</span><button type="button" aria-label="Dismiss" onClick={() => setMsg("")}><X size={14} /></button></p>}
      {!ok && <p className="cg rounded-3xl p-5 text-sm">Chats, groups and study-material sharing need the backend. Set <code>VITE_API_URL</code> and sign in.</p>}

      {ok && tab === "chats" && (
        <div className="cg-shell" data-open={current ? "true" : "false"}>
          <ChatList chats={chats} loaded={loaded} activeId={active} onOpen={open} onNewGroup={() => setDlg("group")} onNewChat={() => setDlg("chat")} onJoinCode={() => setDlg("join")} say={say} refresh={() => void refresh()} />
          <section className="cg-main">
            {current ? <ChatPane key={current.id} chat={current} onBack={() => { setActive(null); void refresh(); }} onChanged={() => void refresh()} say={say} toast={toast} />
              : (
                <div className="m-auto max-w-sm px-6 text-center">
                  <p className="text-5xl">🌿</p>
                  <h2 className="mt-3 text-xl font-semibold">Your study space</h2>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">Pick a chat, or start something new. Share notes, vote on a revision day, hop on a free study call, or run a focus session together.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2"><button type="button" className="cg-primary" onClick={() => setDlg("group")}>New study group</button><button type="button" className="cg-ghost" onClick={() => setDlg("chat")}>Message a classmate</button></div>
                </div>)}
          </section>
        </div>)}
      {ok && tab === "library" && <Library say={say} />}
      {tab === "links" && <Links />}
      {ok && tab === "mod" && isMod && <Moderation say={say} />}

      <PageAICard title="AI Study Partner" items={[
        { label: "Run a study group", q: "What are effective ways to run a study group? Give a short plan.", format: "flash_notes" },
        { label: "Explain to a friend", q: "Help me explain a concept to a classmate simply. Ask me which concept.", format: "eli5" },
        { label: "Plan a revision week", q: "Help me plan a 5-day group revision schedule before exams. Ask which subjects.", format: "flash_notes" }]} />

      <NewGroupModal open={dlg === "group"} onClose={() => setDlg(null)} say={say} onCreated={(id) => { void refresh().then(() => open(id)); toast("Group created"); }} />
      <NewChatModal open={dlg === "chat"} onClose={() => setDlg(null)} say={say} onOpened={(id) => { void refresh().then(() => open(id)); }} />
      <JoinCodeModal open={dlg === "join"} onClose={() => setDlg(null)} say={say} initial={code} onJoined={(id) => { void refresh().then(() => open(id)); toast("You joined the group"); }} />
      {toastText && <div role="status" className="cg fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full px-5 py-2 text-sm font-medium">{toastText}</div>}
    </div>
  );
}
