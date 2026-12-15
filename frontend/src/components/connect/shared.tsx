import { Fragment, useEffect, useState, type ReactNode } from "react";
import { api } from "../../services/api";

export type Say = (e: unknown) => void;
export type Chat = {
  id: number; name: string; display_name: string; description: string; category: string; kind: "group" | "dm"; emoji: string; members: number; joined: boolean;
  peer: { id: number; name: string; online: boolean } | null; last: { text: string; sender_name: string; mine: boolean; at: string } | null;
  unread: number; mention: boolean; invite_code: string; owner: boolean; can_manage: boolean; muted: boolean; has_photo: boolean; photo_v: number; pinned: { id: string; text: string; by: string } | null;
};
export type Msg = {
  id: string; kind: "text" | "call" | "poll" | "voice"; duration?: number; edited?: boolean; text: string; sender_id: number; sender_name: string; mine: boolean; created_at: string;
  file: { id: string; name: string; size: number; content_type: string } | null; reply: { id: string; name: string; text: string } | null;
  reactions: { emoji: string; count: number; mine: boolean }[];
  poll?: { question: string; total: number; my_vote: number | null; options: { text: string; votes: number }[] };
};
export const results = <T,>(d: unknown): T[] => ((d as { results?: T[] })?.results ?? (Array.isArray(d) ? (d as T[]) : []));
export const errText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

const TINTS = [["#f3c9a5", "#e29a73"], ["#bfd8c2", "#8fb79a"], ["#d9c6ee", "#b49ad8"], ["#f1dba0", "#d9b45e"], ["#c4d6ee", "#93b2dc"], ["#f2c3cf", "#dc92a8"]];
export const tint = (s: string) => TINTS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

export const initials = (n: string) => (n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?");

/** Avatar drawn on this device (gradient + initials). Nothing about a student's name is sent to any third party. */
const photoCache = new Map<string, Promise<string>>();
/** Group pictures are private, so they are fetched with the sign-in token and kept for the session. */
function usePhoto(photo?: { chatId: number; v: number } | null) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!photo) { setSrc(""); return; }
    const key = `${photo.chatId}:${photo.v}`;
    if (!photoCache.has(key)) photoCache.set(key, api.blob(`/connect/communities/${photo.chatId}/photo/`).then((b) => URL.createObjectURL(b)));
    let alive = true;
    photoCache.get(key)!.then((u) => { if (alive) setSrc(u); }).catch(() => { photoCache.delete(key); if (alive) setSrc(""); });
    return () => { alive = false; };
  }, [photo?.chatId, photo?.v]); // eslint-disable-line react-hooks/exhaustive-deps
  return src;
}

export function Avatar({ name, emoji, size = 44, online, group, photo }: { name: string; emoji?: string; size?: number; online?: boolean; group?: boolean; photo?: { chatId: number; v: number } | null }) {
  const pic = usePhoto(photo);
  const [a, b] = tint(name || "?");
  const box = { width: size, height: size, background: `linear-gradient(135deg, ${a}, ${b})`, fontSize: size * (group && emoji ? 0.46 : 0.38) };
  return (
    <span className="relative inline-flex shrink-0" role="img" aria-label={`${name}${online === undefined ? "" : online ? ", online" : ", offline"}`}>
      <span className="flex items-center justify-center overflow-hidden rounded-full font-semibold tracking-tight text-white shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_4px_12px_rgba(73,40,32,.12)]" style={box}>{pic ? <img src={pic} alt="" className="h-full w-full object-cover" /> : group && emoji ? emoji : initials(name)}</span>
      {online !== undefined && <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${online ? "bg-emerald-400" : "bg-stone-300"}`} />}
    </span>
  );
}

/** Chats the student muted on this device: no sound and no browser alert. */
const MUTE_KEY = "studify_muted_chats";
export const mutedChats = (): number[] => { try { return JSON.parse(localStorage.getItem(MUTE_KEY) ?? "[]") as number[]; } catch { return []; } };
export function toggleMute(id: number): boolean {
  const cur = mutedChats(), on = !cur.includes(id);
  localStorage.setItem(MUTE_KEY, JSON.stringify(on ? [...cur, id] : cur.filter((x) => x !== id)));
  void api.post(`/connect/communities/${id}/mute/`, { muted: on }).catch(() => undefined); // the server needs to know too, so closed-tab alerts stay quiet
  return on;
}
/** The server is the source of truth for mute, so a second device or a cleared browser stays in step. */
export const syncMuted = (chats: Chat[]) => localStorage.setItem(MUTE_KEY, JSON.stringify(chats.filter((c) => c.muted).map((c) => c.id)));

/** Unguessable room name for free Jitsi study calls. */
export const roomId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (n) => (n % 36).toString(36)).join("");

export const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
export function dayLabel(iso: string) {
  const d = new Date(iso), t = new Date(), y = new Date(Date.now() - 864e5);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  return same(d, t) ? "Today" : same(d, y) ? "Yesterday" : d.toLocaleDateString([], { day: "numeric", month: "short", year: d.getFullYear() === t.getFullYear() ? undefined : "numeric" });
}
export function listTime(iso: string) {
  const d = new Date(iso), t = new Date();
  if (d.toDateString() === t.toDateString()) return clock(iso);
  return Date.now() - d.getTime() < 6 * 864e5 ? d.toLocaleDateString([], { weekday: "short" }) : d.toLocaleDateString([], { day: "numeric", month: "short" });
}

const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)"'])/g;
function inline(text: string, key: string): ReactNode[] {
  // links, `code`, *bold*, _italic_, @mentions — built as React nodes (never raw HTML), so message text can't inject markup.
  return text.split(/(`[^`\n]+`|\*[^*\n]+\*|_[^_\n]+_|https?:\/\/[^\s<]+[^\s<.,;:!?)"']|@[\w.]+)/g).map((p, i) => {
    const k = `${key}${i}`;
    if (!p) return null;
    if (p.startsWith("`") && p.endsWith("`") && p.length > 2) return <code key={k} className="rounded bg-black/10 px-1 py-px font-mono text-[12px]">{p.slice(1, -1)}</code>;
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <strong key={k}>{p.slice(1, -1)}</strong>;
    if (p.startsWith("_") && p.endsWith("_") && p.length > 2) return <em key={k}>{p.slice(1, -1)}</em>;
    if (p.startsWith("@") && p.length > 1) return <span key={k} className="rounded bg-amber-300/40 px-1 font-semibold">{p}</span>;
    if (URL_RE.test(p)) { URL_RE.lastIndex = 0; return <a key={k} href={p} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2 break-all">{p}</a>; }
    URL_RE.lastIndex = 0;
    return <Fragment key={k}>{p}</Fragment>;
  });
}

/** Message text with ``` code blocks (with Copy), `inline code`, *bold*, _italic_, links and @mentions. */
export function RichText({ text, onCopy }: { text: string; onCopy: (code: string) => void }) {
  return <>{text.split(/(```[\s\S]*?```)/g).map((part, i) => {
    if (part.startsWith("```") && part.endsWith("```") && part.length > 6) {
      const code = part.slice(3, -3).replace(/^[a-z+#]*\n/i, "").trim();
      return <div key={i} className="relative"><pre className="cg-code"><code>{code}</code></pre><button type="button" onClick={() => onCopy(code)} className="absolute right-2 top-2 rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] text-white/80 hover:bg-white/25">Copy</button></div>;
    }
    return <span key={i} className="whitespace-pre-wrap break-words">{inline(part, `t${i}`)}</span>;
  })}</>;
}

const EMOJI: Record<string, string[]> = {
  "😀": "😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😛 😜 🤪 🤓 😎 🥳 🤩 😏 😌 😴 🤔 🤨 😐 🙄 😬 😮 😲 😳 🥺 😢 😭 😤 😡 🤯 😱 🥵 🥶 🤗 🫡 🤝".split(" "),
  "👍": "👍 👎 👏 🙌 🙏 💪 ✌️ 🤞 👌 🤌 👋 ✍️ 🫶 ❤️ 🧡 💛 💚 💙 💜 🖤 💯 🔥 ✨ ⭐ 🌟 💡 🎉 🎊 🏆 🎯 ✅ ❌ ⚡ 💥 🚀".split(" "),
  "📚": "📚 📖 📝 ✏️ 🖊️ 📒 📓 📎 📌 📅 ⏰ ⏳ 🧠 🔬 🧪 🧮 💻 ⌨️ 🖥️ 📱 🔌 🔋 🛠️ ⚙️ 🌐 📊 📈 🎓 🏫 🧑‍💻 👩‍🎓 👨‍🎓 ☕ 🍕 🍜 🍫 🎧 🎮 🏏 ⚽ 🌙 ☀️ 🌈".split(" "),
};
export function EmojiPicker({ onPick }: { onPick: (e: string) => void }) {
  const [tab, setTab] = useState(Object.keys(EMOJI)[0]);
  return (
    <div className="cg w-72 rounded-2xl p-2">
      <div className="mb-1 flex gap-1 border-b border-white/50 pb-1">{Object.keys(EMOJI).map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={`cg-icon-btn !h-8 !w-8 text-base ${tab === t ? "!bg-white/70" : ""}`}>{t}</button>)}</div>
      <div className="cg-scroll grid max-h-48 grid-cols-8 gap-0.5 overflow-y-auto">{EMOJI[tab].map((e) => <button key={e} type="button" onClick={() => onPick(e)} className="rounded-lg p-1 text-xl transition hover:scale-110 hover:bg-white/60">{e}</button>)}</div>
    </div>
  );
}
