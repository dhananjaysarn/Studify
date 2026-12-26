import ThemedSelect from "./ui/ThemedSelect";
import { useEffect, useRef, useState } from "react";
import { api } from "../services/api";
import { saveMaterial } from "../services/library";
import { downloadText, toMarkdown } from "../utils/markdown";
import { runAiTask, type AiTask } from "../services/aiTools";
import { useStudyProfile } from "../store/studyProfile";

type Tool = { id: AiTask; label: string; placeholder: string; extra?: "style" | "count" };
const study: Tool[] = [
  { id: "doubt", label: "Doubt", placeholder: "Type your question or topic" },
  { id: "quiz", label: "Quiz", placeholder: "Topic for the quiz", extra: "count" },
  { id: "flashcards", label: "Flashcards", placeholder: "Topic for flashcards", extra: "count" },
  { id: "study_plan", label: "Study plan", placeholder: "Exam / subjects to plan for" },
  { id: "syllabus", label: "Syllabus", placeholder: "Course + semester, e.g. Computer Engg Sem 4 (MSBTE)" },
  { id: "repeated_topics", label: "Repeated topics", placeholder: "Subject, e.g. Operating Systems" },
  { id: "paper_answers", label: "Paper answers", placeholder: "Paste the exam question(s)", extra: "style" },
];
const career: Tool[] = [
  { id: "career_roadmap", label: "Roadmap", placeholder: "Target job role, e.g. Full Stack Developer" },
  { id: "interview_questions", label: "Interview Qs", placeholder: "Role to prepare for" },
  { id: "interview_feedback", label: "AI feedback", placeholder: "Question :: your answer" },
];

const inp = "w-full rounded-xl border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";

function Quiz({ qs }: { qs: any[] }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  return <div className="space-y-3">{qs.map((q, i) => (
    <div key={i} className="rounded-xl border p-3 text-sm"><p className="font-medium">{i + 1}. {q.q}</p>
      {q.options?.map((o: string, j: number) => (
        <button key={j} onClick={() => setPicked({ ...picked, [i]: j })}
          className={`mt-1 block w-full rounded-lg border px-2 py-1 text-left ${picked[i] === undefined ? "" : j === q.answer_index ? "bg-emerald-100" : picked[i] === j ? "bg-red-100" : ""}`}>{o}</button>))}
      {picked[i] !== undefined && <p className="mt-2 text-xs opacity-80">{q.explanation}</p>}
    </div>))}</div>;
}
function Cards({ cards }: { cards: any[] }) {
  const [open, setOpen] = useState<Record<number, boolean>>({});
  return <div className="grid gap-2 sm:grid-cols-2">{cards.map((c, i) => (
    <button key={i} onClick={() => setOpen({ ...open, [i]: !open[i] })} className="rounded-xl border p-3 text-left text-sm">
      {open[i] ? c.back : <strong>{c.front}</strong>}<span className="mt-1 block text-[10px] opacity-60">tap to flip</span></button>))}</div>;
}
function Generic({ data }: { data: any }) {
  if (data == null) return null;
  if (typeof data === "string" || typeof data === "number") return <span>{String(data)}</span>;
  if (Array.isArray(data)) return <ul className="ml-4 list-disc space-y-1">{data.map((d, i) => <li key={i}><Generic data={d} /></li>)}</ul>;
  return <div className="space-y-2">{Object.entries(data).map(([k, v]) => (
    <div key={k}><p className="text-[11px] font-semibold uppercase opacity-60">{k.replace(/_/g, " ")}</p><Generic data={v} /></div>))}</div>;
}

export default function AIStudio({ mode }: { mode: "study" | "career" }) {
  const tools = mode === "study" ? study : career;
  const { profile } = useStudyProfile();
  const [tool, setTool] = useState<Tool>(tools[0]);
  const [text, setText] = useState("");
  const [style, setStyle] = useState("easy");
  const [count, setCount] = useState(5);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");
  const [data, setData] = useState<any>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (data || err) end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [data, err]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [note, setNote] = useState("");

  async function run() {
    if (!text.trim() && !(tool.id === "doubt" && photo)) return;
    setState("loading"); setData(null);
    try {
      if (tool.id === "doubt" && photo) {
        if (!api.isConfigured) throw new Error("Backend not connected. Set VITE_API_URL in .env and start Django.");
        const fd = new FormData();
        fd.append("image", photo); fd.append("question", text); fd.append("format", "steps");
        const r = await api.upload<{ answer: string }>("/ai/photo-doubt/", fd);
        setData({ answer: r?.answer ?? "" }); setState("idle"); return;
      }
      let input: any = { text, count, style };
      if (tool.id === "interview_feedback") { const [question, answer] = text.split("::"); input = { question: question?.trim(), answer: answer?.trim() }; }
      if (tool.id === "study_plan") input = { text, schedule: profile.schedule };
      if (tool.id === "syllabus") input = { text, learner: profile.learner };
      if (tool.id === "career_roadmap") input = { text, skills: profile.schedule.subjects, goals: profile.learner.goals };
      setData(await runAiTask(tool.id, input, profile)); setState("idle");
    } catch (e) { setErr(e instanceof Error ? e.message : "Request failed"); setState("error"); }
  }

  const r = data;
  return (
    <section className="rounded-2xl border border-[var(--color-border)] p-4">
      <div className="flex flex-wrap gap-2">{tools.map((t) => (
        <button key={t.id} onClick={() => { setTool(t); setData(null); setState("idle"); }}
          className={`rounded-full border px-3 py-1 text-xs ${t.id === tool.id ? "bg-[var(--color-primary)] text-white" : ""}`}>{t.label}</button>))}</div>
      <textarea className={`${inp} mt-3`} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={tool.placeholder} />
      {tool.id === "doubt" && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <label className="cursor-pointer rounded-lg border px-3 py-1.5">📷 {photo ? "Change photo" : "Snap or upload the question"}
            <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={(e) => {
              const f = e.target.files?.[0] ?? null; e.target.value = "";
              if (f && f.size > 4 * 1024 * 1024) { setErr("Photo is over 4 MB. Try a smaller one."); setState("error"); return; }
              setPhoto(f);
            }} /></label>
          {photo && <><span className="max-w-[12rem] truncate">{photo.name}</span><button className="underline" onClick={() => setPhoto(null)}>Remove</button></>}
          <span className="opacity-60">Clear, well-lit, one question at a time works best.</span>
        </div>)}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {tool.extra === "style" && <ThemedSelect className="rounded-lg border bg-transparent px-2 py-1 text-xs" value={style} onChange={(e) => setStyle(e.target.value)}>
          <option value="flash">Flash notes</option><option value="easy">Easy answer</option><option value="long">Long answer</option></ThemedSelect>}
        {tool.extra === "count" && <input type="number" min={3} max={15} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-16 rounded-lg border bg-transparent px-2 py-1 text-xs" />}
        <button onClick={run} disabled={state === "loading"} className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm text-white">{state === "loading" ? "Thinking…" : "Generate"}</button>
      </div>
      {state === "error" && <p className="mt-3 text-sm text-red-500">{err}</p>}
      {note && <p role="status" className="mt-2 text-xs">{note}</p>}
      {r && <div className="mt-4 text-sm">
        <div className="mb-2 flex gap-4 text-xs">
          <button className="underline" onClick={() => downloadText(`studify-${tool.id}.md`, `# ${tool.label}

${toMarkdown(r)}

(AI-generated by Studify: verify important facts.)`)}>⬇ Download these notes</button>
          <button className="underline" onClick={async () => {
            try { await saveMaterial({ title: `${tool.label}: ${text.slice(0, 60) || "photo question"}`, subject: text.slice(0, 60), kind: ({ quiz: "quiz", flashcards: "flashcards", study_plan: "plan", doubt: "answer", paper_answers: "answer" } as Record<string, string>)[tool.id] ?? "notes", content: r }); setNote("Saved to My saved material."); }
            catch (e) { setNote(e instanceof Error ? e.message : "Couldn't save."); }
          }}>💾 Save to my material</button></div>
        {tool.id === "quiz" && Array.isArray(r.questions) ? <Quiz qs={r.questions} />
          : tool.id === "flashcards" && Array.isArray(r.cards) ? <Cards cards={r.cards} /> : <Generic data={r} />}
        <p className="mt-3 text-[11px] opacity-60">AI-generated from standard syllabi. Verify important facts with your textbook or university site.</p>
      </div>}
      <div ref={end} />
    </section>
  );
}
