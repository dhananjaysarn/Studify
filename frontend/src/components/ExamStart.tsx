import { useState } from "react";
import { Link } from "react-router-dom";
import { askAI } from "./PageAICard";
import { useAcademicData } from "../hooks/useAcademicData";
import { daysLeft } from "../utils/studentTools";

const ACTIONS = [
  { icon: "❓", label: "Important questions", format: "auto", q: (t: string) => `List the important exam questions on "${t}" with short model answers.` },
  { icon: "⚡", label: "Revise fast", format: "flash_notes", q: (t: string) => `Give me quick revision notes on "${t}".` },
  { icon: "📝", label: "Quiz me", format: "quiz", q: (t: string) => `Quiz me on "${t}".` },
  { icon: "📅", label: "Study plan", format: "auto", q: (t: string) => `Make me a simple day-by-day study plan to pass my exam on "${t}".` },
];

/** The quick start: pick a subject, tap once, study. */
export default function ExamStart() {
  const { subjects, exams } = useAcademicData();
  const [topic, setTopic] = useState("");
  const next = exams
    .filter((e) => e.date && daysLeft(e.date.slice(0, 10)) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const days = next ? daysLeft(next.date.slice(0, 10)) : null;
  const chosen = topic.trim() || next?.subject || "";
  return (
    <section className="mx-auto w-full max-w-2xl space-y-3 rounded-2xl border border-[var(--color-primary)] bg-[var(--color-surface)] p-4 sm:p-6">
      <h1 className="text-2xl font-semibold text-[var(--color-text)]">Get ready for your exam</h1>
      {next && <p className="text-sm font-semibold text-[var(--color-primary)]">{next.subject}: {days === 0 ? "exam today" : `${days} day${days === 1 ? "" : "s"} left`}</p>}
      <label className="block text-sm text-[var(--color-text-secondary)]">
        1. Type a subject or topic
        <input list="exam-subjects" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={next?.subject || "Example: DBMS normalization"} className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-3 text-base text-[var(--color-text)]" />
        <datalist id="exam-subjects">{subjects.map((s) => <option key={s.id} value={s.name} />)}</datalist>
      </label>
      <p className="text-sm text-[var(--color-text-secondary)]">2. Tap what you need</p>
      <div className="grid grid-cols-2 gap-2">
        {ACTIONS.map((a) => (
          <button key={a.label} type="button" disabled={!chosen} onClick={() => askAI(a.q(chosen), a.format)} className="rounded-xl border border-[var(--color-border)] px-3 py-3 text-sm font-semibold disabled:opacity-40">
            <span aria-hidden="true">{a.icon} </span>{a.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-x-5 text-sm font-semibold text-[var(--color-primary)]">
        <Link to="/learn?tab=papers" className="py-2">Old papers</Link>
        <Link to="/learn?tab=notes" className="py-2">My notes</Link>
        <Link to="/learn" className="py-2">Add exam date</Link>
      </div>
      <p className="text-center text-xs opacity-60">AI can be wrong. Check answers with your textbook.</p>
    </section>
  );
}
