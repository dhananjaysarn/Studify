import { Link } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import { useAcademicData } from "../hooks/useAcademicData";

export default function FirstSteps() {
  const { student, notes } = useAppContext();
  const { subjects } = useAcademicData();
  const steps = [
    { done: Boolean(student?.targetRole), label: "Set up your profile", to: "/profile" },
    { done: subjects.length > 0, label: "Add your first subject", to: "/learn" },
    { done: notes.length > 0, label: "Write your first note", to: "/learn?tab=notes" },
  ];
  if (steps.every((s) => s.done)) return null;
  return (
    <section className="space-y-1 rounded-2xl border border-[var(--color-primary)] bg-[var(--color-surface)] p-4">
      <h2 className="text-sm font-semibold">New here? {steps.filter((s) => s.done).length} of 3 done</h2>
      {steps.map((s) => (
        <Link key={s.label} to={s.to} className="flex gap-2 py-1.5 text-sm"><span aria-hidden="true">{s.done ? "✅" : "⬜"}</span>{s.label}</Link>
      ))}
      <Link to="/guide" className="inline-block py-1 text-sm font-semibold text-[var(--color-primary)]">Read the full guide →</Link>
    </section>
  );
}
