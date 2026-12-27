import { Link } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import { useAcademicData } from "../../hooks/useAcademicData";
import { daysLeft } from "../../utils/studentTools";

const box = "rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-4";
const label = "text-[10px] font-semibold uppercase tracking-wider text-[var(--color-primary)]";
const main = "text-sm font-bold text-[var(--color-text)]";
const small = "text-xs text-[var(--color-text-secondary)]";

type View = { badge?: string; exam: string; examNote: string; progress?: number; role: string; skill: string; due: string; dueNote: string };

const BLANK: View = { exam: "—", examNote: "Log in to see your next exam", role: "—", skill: "—", due: "—", dueNote: "" };

function Card({ v }: { v: View }) {
  return (
    <div className="studify-card relative rounded-[28px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xl">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-soft)] pb-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-text-muted)]">Student Workspace</span>
          <h2 className="text-base font-bold text-[var(--color-text)]">Today's Priorities</h2>
        </div>
        {v.badge && <span className="rounded-full bg-[var(--color-success-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-success)]">{v.badge}</span>}
      </div>
      <div className="mt-5 space-y-3">
        <div className={box}>
          <span className={label}>Next exam</span>
          <p className={main}>{v.exam}</p>
          <p className={small}>{v.examNote}</p>
          {v.progress !== undefined && (
            <div className="mt-3 flex items-center gap-2">
              <progress className="h-2 w-full" max={100} value={v.progress} aria-label="Exam preparation" />
              <span className={small}>{v.progress}%</span>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className={box}><span className={label}>Target role</span><p className={main}>{v.role}</p></div>
          <div className={box}><span className={label}>Skill to improve</span><p className={main}>{v.skill}</p></div>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--color-border)] px-3.5 py-2">
          <span className={small}>Upcoming: {v.due}</span>
          <span className="text-xs font-medium text-[var(--color-primary)]">{v.dueNote}</span>
        </div>
        {v === BLANK && <Link to="/login" className="block py-1 text-center text-sm font-semibold text-[var(--color-primary)]">Log in →</Link>}
      </div>
    </div>
  );
}

const inDays = (date: string) => {
  const n = daysLeft(date.slice(0, 10));
  return n === 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`;
};
const upcoming = <T,>(items: T[], date: (x: T) => string) =>
  items.filter((x) => date(x) && daysLeft(date(x).slice(0, 10)) >= 0).sort((a, b) => date(a).localeCompare(date(b)))[0];

function MyCard() {
  const { student, skills, assignments } = useAppContext();
  const { exams, loading, error } = useAcademicData();
  const exam = upcoming(exams, (e) => e.date);
  const task = upcoming(assignments.filter((a) => !/complete|submit/i.test(a.status)), (a) => a.deadline);
  const gap = [...skills].filter((s) => s.progress < s.target).sort((a, b) => a.progress - b.progress)[0];
  return (
    <Card v={{
      badge: student.semester ? `Semester ${student.semester.replace(/^sem(ester)?\s*/i, "")}` : undefined,
      exam: exam?.subject ?? (loading ? "Loading…" : "—"),
      examNote: exam ? `${exam.type || "Exam"} · ${inDays(exam.date)}` : error || (loading ? "" : "No upcoming exam added"),
      progress: exam?.progress || undefined,
      role: student.targetRole || "Not set",
      skill: gap ? `${gap.name} (${gap.progress}%)` : "Not set",
      due: task?.title ?? "Nothing due",
      dueNote: task ? inDays(task.deadline) : "",
    }} />
  );
}

export default function HeroPreview() {
  const { isAuthenticated } = useAppContext();
  return isAuthenticated ? <MyCard /> : <Card v={BLANK} />;
}
