import { ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../services/api";
import { results, type Say } from "./shared";

type MsgReport = { id: number; community: string; sender: string; text: string; reason: string; details: string; reporter: string; at: string };
type ItemReport = { id: number; target_type: string; target_id: number; reason: string; details: string; at: string };

/** Moderator inbox: reported chat messages, plus reported posts, comments and shared study material. */
export default function Moderation({ say }: { say: Say }) {
  const [msgs, setMsgs] = useState<MsgReport[]>([]);
  const [items, setItems] = useState<ItemReport[]>([]);
  const [done, setDone] = useState(false);
  const load = useCallback(() => Promise.all([api.get("/connect/message-reports/"), api.get("/connect/reports/queue/")]).then(([m, i]) => { setMsgs(results<MsgReport>(m)); setItems(results<ItemReport>(i)); setDone(true); }).catch((e) => { say(e); setDone(true); }), [say]);
  useEffect(() => { void load(); }, [load]);
  const act = (url: string, body: object) => void api.post(url, body).then(load).catch(say);
  const empty = done && msgs.length === 0 && items.length === 0;
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={16} />Reports waiting for review ({msgs.length + items.length})</p>
      {empty && <div className="cg-soft rounded-3xl p-8 text-center text-sm"><p className="text-3xl">🌿</p><p className="mt-2 font-semibold">All calm</p><p className="opacity-70">Nothing has been reported.</p></div>}
      {msgs.map((r) => (
        <article key={`m${r.id}`} className="studify-card space-y-2 p-4 text-sm">
          <p className="text-xs opacity-70">Chat message in <strong>{r.community}</strong> · reported by {r.reporter} · {r.reason}</p>
          <p className="rounded-2xl bg-black/5 px-3 py-2"><strong>{r.sender}:</strong> {r.text}</p>
          <div className="flex gap-2"><button type="button" className="cg-primary !bg-red-700" onClick={() => act("/connect/message-reports/", { report_id: r.id, delete: true })}>Delete message</button><button type="button" className="cg-ghost" onClick={() => act("/connect/message-reports/", { report_id: r.id })}>Keep it</button></div>
        </article>))}
      {items.map((r) => (
        <article key={`i${r.id}`} className="studify-card space-y-2 p-4 text-sm">
          <p className="text-xs opacity-70">{r.target_type} #{r.target_id} · {r.reason}{r.details ? ` · ${r.details}` : ""}</p>
          <div className="flex gap-2">{r.target_type !== "resource" && <button type="button" className="cg-primary !bg-red-700" onClick={() => act("/connect/reports/queue/", { report_id: r.id, hide: true })}>Hide it</button>}<button type="button" className="cg-ghost" onClick={() => act("/connect/reports/queue/", { report_id: r.id })}>Dismiss</button></div>
        </article>))}
    </div>
  );
}
