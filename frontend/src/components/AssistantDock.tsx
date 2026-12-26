import { Sparkles, Send, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AnswerStyle from "./AnswerStyle";
import { useAppContext } from "../context/AppContext";
import { runAiTask } from "../services/aiTools";
import { useStudyProfile } from "../store/studyProfile";

type Msg = { role: "you" | "ai"; text: string; data?: any };
const formats = [["auto", "Auto"], ["flash_notes", "Flash notes"], ["short", "Short answer"], ["long", "Long answer"], ["steps", "Step by step"], ["eli5", "Explain simply"], ["flashcards", "Flashcards"], ["quiz", "Quiz me"]] as const;
const prompts: Record<string, string[]> = {
  learn: ["Explain my weakest subject simply", "Make flash notes for tomorrow's topic", "Quiz me on what I studied this week"],
  grow: ["Which goal should I focus on today?", "Plan my pending tasks by priority", "How do I keep my streak going?"],
  career: ["What skills am I missing for my target role?", "Give me a 3-month roadmap", "Ask me an interview question"],
  discover: ["Which opportunities fit me best?", "How do I prepare for a hackathon?", "Help me write a scholarship application"],
  profile: ["What should I improve in my profile?", "Suggest goals for this semester"],
};

export default function AssistantDock() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const app = useAppContext();
  const { profile } = useStudyProfile();
  const { search } = useLocation();
  const page = pathname.startsWith("/career") && search.includes("opportunities") ? "discover" : (["learn", "grow", "career", "profile", "build", "connect"].find((p) => pathname.startsWith(`/${p}`)) ?? (pathname.startsWith("/ai-brain") ? "learn" : "learn"));
  const [open, setOpen] = useState(false);
  const [fmt, setFmt] = useState<string>("auto");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>(() => { try { return JSON.parse(localStorage.getItem("studify_assistant") ?? "[]"); } catch { return []; } });
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { localStorage.setItem("studify_assistant", JSON.stringify(msgs.slice(-30).map((m) => ({ ...m, data: m.data && { ...m.data, quiz: undefined } })))); end.current?.scrollIntoView(); }, [msgs, open]);

  // Real data from the page the student is on, so answers are specific to them
  const pageData = useMemo(() => ({
    student: { course: app.student.course, level: app.student.level, semester: app.student.semester },
    learn: { assignments: app.assignments.slice(0, 8).map((a) => ({ t: a.title, s: a.subject, d: a.deadline, st: a.status })), notes: app.notes.length },
    grow: { goals: app.goals.slice(0, 8).map((g) => ({ t: g.title, p: g.progress, st: g.status })), tasks: app.tasks.slice(0, 10).map((t) => ({ t: t.title, done: t.completed })), roadmap: app.roadmap.slice(0, 6).map((r) => ({ t: r.title, st: r.status })) },
    career: { role: app.career.role, goal: app.career.careerGoal, skills: app.skills.slice(0, 12).map((s) => ({ n: s.name, p: s.progress })), projects: app.projects.map((p) => p.name), certs: app.certifications.map((c) => c.name) },
    discover: { saved: app.opportunities.filter((o: any) => o.saved).slice(0, 8).map((o) => o.title), total: app.opportunities.length },
  }), [app]);

  useEffect(() => {
    const h = (e: Event) => { const d = (e as CustomEvent<{ q: string; format?: string }>).detail; setOpen(true); if (d.format) setFmt(d.format); void send(d.q, d.format ?? fmt); };
    window.addEventListener("studify:ask", h);
    return () => window.removeEventListener("studify:ask", h);
  });

  async function send(q: string, f = fmt) {
    if (!q.trim() || busy) return;
    const history = msgs.slice(-8).map((m) => ({ role: m.role, text: m.text.slice(0, 400) }));
    setMsgs((m) => [...m, { role: "you", text: q }]); setText(""); setBusy(true);
    try {
      const r: any = await runAiTask("assist", { text: q }, profile, { page, page_data: { ...pageData.student && { student: pageData.student }, [page]: (pageData as any)[page] }, history, format: f });
      setMsgs((m) => [...m, { role: "ai", text: r.answer ?? "", data: r }]);
    } catch (e) { setMsgs((m) => [...m, { role: "ai", text: e instanceof Error ? e.message : "Something went wrong." }]); }
    setBusy(false);
  }

  if (pathname.startsWith("/ai-brain")) return null; // the page itself is the chat
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Open Studify AI" className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-lg"><Sparkles size={22} /></button>
      {open && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex h-[85vh] flex-col rounded-t-2xl border bg-[var(--color-background)] shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[600px] sm:w-[400px] sm:rounded-2xl">
          <div className="flex items-center justify-between border-b px-4 py-3"><div><p className="text-sm font-semibold">Studify AI</p><p className="text-[11px] opacity-60">Helping you with {page}</p></div>
            <button onClick={() => setOpen(false)}><X size={18} /></button></div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {!msgs.length && <div className="space-y-2"><p>Hi {app.student.name?.split(" ")[0] || "there"}! Ask me anything about your studies, goals, career or opportunities.</p>
              {(prompts[page] ?? prompts.learn).map((p) => <button key={p} onClick={() => send(p)} className="block w-full rounded-xl border px-3 py-2 text-left">{p}</button>)}</div>}
            {msgs.map((m, i) => <Bubble key={i} m={m} onFollow={send} go={(r) => { setOpen(false); navigate(r); }} />)}
            {busy && <p className="opacity-60">Thinking… this can take up to 30 seconds</p>}<div ref={end} />
          </div>
          <div className="border-t p-3">
            <div className="mb-2"><AnswerStyle /></div>
            <div className="mb-2 flex gap-1 overflow-x-auto pb-1">{formats.map(([id, l]) => (
              <button key={id} onClick={() => setFmt(id)} className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${fmt === id ? "bg-[var(--color-primary)] text-white" : ""}`}>{l}</button>))}</div>
            <div className="flex gap-2"><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(text)} placeholder="Ask your doubt…" className="flex-1 rounded-xl border bg-transparent px-3 py-2 text-sm" />
              <button onClick={() => send(text)} disabled={busy} className="rounded-xl bg-[var(--color-primary)] px-3 text-white"><Send size={16} /></button></div>
          </div>
        </div>)}
    </>
  );
}

function Bubble({ m, onFollow, go }: { m: Msg; onFollow: (q: string) => void; go: (r: string) => void }) {
  const [flip, setFlip] = useState<Record<number, boolean>>({});
  const [pick, setPick] = useState<Record<number, number>>({});
  if (m.role === "you") return <div className="ml-8 rounded-2xl bg-[var(--color-primary)] px-3 py-2 text-white">{m.text}</div>;
  const d = m.data ?? {};
  return (
    <div className="mr-4 space-y-2 rounded-2xl border px-3 py-2">
      <p className="whitespace-pre-wrap">{m.text}</p>
      {d.bullets?.length > 0 && <ul className="ml-4 list-disc space-y-1">{d.bullets.map((b: string, i: number) => <li key={i}>{b}</li>)}</ul>}
      {d.cards?.length > 0 && <div className="grid gap-2">{d.cards.map((c: any, i: number) => <button key={i} onClick={() => setFlip({ ...flip, [i]: !flip[i] })} className="rounded-lg border p-2 text-left">{flip[i] ? c.back : <strong>{c.front}</strong>}</button>)}</div>}
      {d.quiz?.length > 0 && d.quiz.map((q: any, i: number) => (<div key={i}><p className="font-medium">{q.q}</p>{q.options?.map((o: string, j: number) => (
        <button key={j} onClick={() => setPick({ ...pick, [i]: j })} className={`mt-1 block w-full rounded-lg border px-2 py-1 text-left ${pick[i] === undefined ? "" : j === q.answer_index ? "bg-emerald-100" : pick[i] === j ? "bg-red-100" : ""}`}>{o}</button>))}
        {pick[i] !== undefined && <p className="mt-1 text-xs opacity-70">{q.explanation}</p>}</div>))}
      {d.actions?.length > 0 && <div className="flex flex-wrap gap-2">{d.actions.map((a: any, i: number) => <button key={i} onClick={() => go(a.route)} className="rounded-full bg-indigo-50 px-3 py-1 text-xs text-[var(--color-primary)]">{a.label}</button>)}</div>}
      {d.follow_ups?.length > 0 && <div className="flex flex-wrap gap-1">{d.follow_ups.map((f: string, i: number) => <button key={i} onClick={() => onFollow(f)} className="rounded-full border px-2 py-1 text-[11px]">{f}</button>)}</div>}
    </div>
  );
}
