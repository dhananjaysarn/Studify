import { Lightbulb, Mic, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import { resolveRole } from "../data/careerGuidance";
import { nextQuestion, questionsFor } from "../data/interviewQuestions";

const KEY = "studify_interview_done";
const read = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };

export default function InterviewPractice() {
  const navigate = useNavigate();
  const { career, student, sendAiMessage } = useAppContext();
  const role = resolveRole(career.role || student.targetRole || "");
  const all = useMemo(() => questionsFor(role), [role]);
  const [done, setDone] = useState<string[]>(read);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const [showTip, setShowTip] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const question = nextQuestion(all, done, skipped);
  const doneHere = all.filter((q) => done.includes(q.id)).length;

  useEffect(() => { setAnswer(""); setShowTip(false); setSeconds(0); }, [question?.id]);
  useEffect(() => { const id = window.setInterval(() => setSeconds((s) => s + 1), 1000); return () => window.clearInterval(id); }, [question?.id]);

  if (!question) return null;
  const mark = () => { const next = [...new Set([...done, question.id])]; setDone(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <section aria-label="Interview practice" className="studify-card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">Interview practice · {role}</p>
          <p className="text-sm">{doneHere} of {all.length} questions practised</p>
        </div>
        <span className="rounded-full border px-3 py-1 font-mono text-xs" aria-label={`Time spent ${clock}`}>{clock}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${(100 * doneHere) / all.length}%` }} /></div>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-wide opacity-60">{question.kind === "technical" ? "Technical question" : "Behavioural question"}</p>
        <h2 className="text-lg font-semibold">{question.text}</h2>
        <button type="button" onClick={() => setShowTip((v) => !v)} aria-expanded={showTip} className="inline-flex items-center gap-1 text-xs text-[var(--color-primary)] underline">
          <Lightbulb size={12} aria-hidden="true" />{showTip ? "Hide" : "Show"} what a good answer includes
        </button>
        {showTip && <p className="rounded-lg bg-[var(--color-surface-soft)] p-3 text-sm">{question.tip}{question.kind === "behavioral" && " Structure: Situation, Task, Action, Result."}</p>}
      </div>

      <label className="block space-y-1 text-sm">
        <span className="font-medium"><Mic size={13} className="mr-1 inline" aria-hidden="true" />Your answer (say it out loud, then write the key points)</span>
        <textarea aria-label="Your answer" rows={5} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer here…" className="w-full rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm" />
      </label>

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={answer.trim().length < 20} onClick={() => { void sendAiMessage(`Act as a friendly interviewer for a ${role} role. Question: "${question.text}"\nMy answer: ${answer}\nGive me a score out of 10, what was good, what to improve, and a stronger sample answer.`); navigate("/ai-brain"); }}
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-50"><Sparkles size={14} aria-hidden="true" />Get AI feedback</button>
        <button type="button" onClick={mark} className="rounded-lg bg-[var(--color-primary)] px-3 py-2 text-sm font-medium text-white">I practised this, next question</button>
        <button type="button" onClick={() => setSkipped((s) => [...s, question.id])} className="rounded-lg border px-3 py-2 text-sm">Skip</button>
        {doneHere > 0 && <button type="button" onClick={() => { setDone([]); localStorage.removeItem(KEY); }} className="ml-auto text-xs underline opacity-70">Start over</button>}
      </div>
    </section>
  );
}
