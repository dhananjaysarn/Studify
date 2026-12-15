import ThemedSelect from "./ui/ThemedSelect";
import { useEffect, useState } from "react";
import { runAiTask } from "../services/aiTools";
import { logSignal, useStudyProfile } from "../store/studyProfile";

type Q = { q: string; type: "single" | "multi" | "truefalse"; options: string[]; answers: number[]; marks: number; topic: string; explanation: string };
type Attempt = { at: string; subject: string; score: number; total: number; weak: string[] };
const HKEY = "studify_exam_attempts";
const inp = "rounded-xl border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";

export default function ExamMode() {
  const { profile } = useStudyProfile();
  const [subject, setSubject] = useState(profile.schedule.subjects.split(",")[0]?.trim() ?? "");
  const [count, setCount] = useState(10);
  const [level, setLevel] = useState(profile.learner.difficulty);
  const [qs, setQs] = useState<Q[]>([]);
  const [ans, setAns] = useState<Record<number, number[]>>({});
  const [done, setDone] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");
  const [secs, setSecs] = useState(0);
  const [history, setHistory] = useState<Attempt[]>(() => { try { return JSON.parse(localStorage.getItem(HKEY) ?? "[]"); } catch { return []; } });

  useEffect(() => { if (!qs.length || done) return; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [qs, done]);

  async function start() {
    if (!subject.trim()) return;
    setState("loading"); setQs([]); setAns({}); setDone(false); setSecs(0);
    try {
      const r = await runAiTask<{ questions: Q[] }>("exam_questions", { subject, count, difficulty: level, course: profile.learner.course, board: profile.learner.board }, profile);
      const valid = (r.questions ?? []).filter((q) => q.q && Array.isArray(q.options) && q.options.length >= 2 && Array.isArray(q.answers) && q.answers.length);
      if (!valid.length) throw new Error("The AI returned no usable questions. Try again.");
      setQs(valid.slice(0, count)); setState("idle");
    } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); setState("error"); }
  }
  const choose = (i: number, j: number, multi: boolean) => {
    if (done) return;
    setAns((a) => { const cur = a[i] ?? []; return { ...a, [i]: multi ? (cur.includes(j) ? cur.filter((x) => x !== j) : [...cur, j]) : [j] }; });
  };
  const correct = (i: number) => { const a = [...(ans[i] ?? [])].sort().join(), b = [...qs[i].answers].sort().join(); return a === b; };
  const total = qs.reduce((t, q) => t + (q.marks || 1), 0);
  const score = qs.reduce((t, q, i) => t + (correct(i) ? q.marks || 1 : 0), 0);

  function submit() {
    const weak = [...new Set(qs.filter((_, i) => !correct(i)).map((q) => q.topic).filter(Boolean))];
    const h = [...history, { at: new Date().toISOString(), subject, score, total, weak }].slice(-20);
    setHistory(h); localStorage.setItem(HKEY, JSON.stringify(h)); setDone(true);
    logSignal("exam_attempt", `${subject} ${score}/${total}; weak: ${weak.join(", ")}`);
  }
  const pct = total ? Math.round((score / total) * 100) : 0;
  const weakNow = [...new Set(qs.filter((_, i) => !correct(i)).map((q) => q.topic))];

  return (
    <section className="mb-6 rounded-2xl border border-[var(--color-border)] p-4">
      <h3 className="font-semibold">Exam mode: important questions</h3>
      <p className="text-xs opacity-70">AI picks frequently examined questions. Choose with radio buttons (one answer) or checkboxes (multiple answers), then submit for your score.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input className={`${inp} flex-1`} placeholder="Subject, e.g. Operating Systems" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <input type="number" min={5} max={20} className={`${inp} w-20`} value={count} onChange={(e) => setCount(Number(e.target.value))} />
        <ThemedSelect className={inp} value={level} onChange={(e) => setLevel(e.target.value as typeof level)}>{["Easy", "Medium", "Hard"].map((l) => <option key={l}>{l}</option>)}</ThemedSelect>
        <button onClick={start} disabled={state === "loading"} className="rounded-xl bg-[var(--color-primary)] px-4 text-sm text-white">{state === "loading" ? "Preparing…" : qs.length ? "New paper" : "Start exam"}</button>
      </div>
      {state === "error" && <p className="mt-3 text-sm text-red-500">{err}</p>}
      {qs.length > 0 && <p className="mt-3 text-xs">Time {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")} · Answered {Object.keys(ans).length}/{qs.length}</p>}
      <div className="mt-2 space-y-4">
        {qs.map((q, i) => {
          const multi = q.type === "multi";
          return (
            <fieldset key={i} className="rounded-xl border p-3 text-sm">
              <legend className="px-1 text-xs opacity-60">Q{i + 1} · {q.marks || 1} mark{(q.marks || 1) > 1 ? "s" : ""} · {multi ? "select all that apply" : "select one"}</legend>
              <p className="font-medium">{q.q}</p>
              {q.options.map((o, j) => {
                const picked = (ans[i] ?? []).includes(j), right = q.answers.includes(j);
                return (
                  <label key={j} className={`mt-1 flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 ${done ? (right ? "bg-emerald-100" : picked ? "bg-red-100" : "") : ""}`}>
                    <input type={multi ? "checkbox" : "radio"} name={`q${i}`} checked={picked} disabled={done} onChange={() => choose(i, j, multi)} />{o}
                  </label>);
              })}
              {done && <p className="mt-2 text-xs"><strong>{correct(i) ? "Correct. " : "Incorrect. "}</strong>{q.explanation}</p>}
            </fieldset>);
        })}
      </div>
      {qs.length > 0 && !done && <button onClick={submit} className="mt-4 rounded-xl bg-emerald-600 px-5 py-2 text-sm text-white">Submit exam</button>}
      {done && (
        <div className="mt-4 rounded-xl bg-indigo-50 p-4 text-sm">
          <p className="text-lg font-semibold">{score}/{total} ({pct}%)</p>
          <p>{pct >= 75 ? "Strong result. Try the Hard level next." : pct >= 50 ? "Decent. Revise the weak topics below and retry." : "Needs work. Study the explanations, then take a fresh paper."}</p>
          {weakNow.length > 0 && <p className="mt-1">Weak topics: {weakNow.join(", ")}</p>}
        </div>)}
      {history.length > 0 && <div className="mt-4 text-xs"><p className="font-semibold">Past attempts</p>
        {history.slice(-5).reverse().map((h, i) => <p key={i} className="opacity-80">{new Date(h.at).toLocaleDateString()} · {h.subject}: {h.score}/{h.total}</p>)}</div>}
    </section>
  );
}
