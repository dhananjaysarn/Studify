import { Link } from "react-router-dom";
import { askAI } from "./PageAICard";
import { useAppContext } from "../context/AppContext";

const box = "rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4";

const PORTALS = [
  { name: "NATS apprenticeship", url: "https://nats.education.gov.in", text: "Paid on-job training for diploma and degree students." },
  { name: "AICTE internships", url: "https://internship.aicte-india.org", text: "Internships for technical students." },
  { name: "National Career Service", url: "https://www.ncs.gov.in", text: "Government job search and career help." },
  { name: "Skill India Digital", url: "https://www.skillindiadigital.gov.in", text: "Skill courses and certificates." },
];

const PATHS = [
  { icon: "💼", title: "Get a job", q: "Make me a simple 90-day plan to get my first job after my diploma or degree." },
  { icon: "🎓", title: "Study further", q: "What higher study options do I have after my diploma or degree, and how do I prepare? Tell me what to confirm on official sites." },
  { icon: "🏛️", title: "Government exams", q: "Which government exams and posts fit my course, and how should I start? Tell me what to confirm on official notifications." },
];

export default function CareerStart() {
  const { skills, projects, student } = useAppContext();
  const steps = [
    { done: Boolean(student?.targetRole), label: "Choose your target role", to: "/profile" },
    { done: skills.length >= 3, label: "Add 3 skills", to: "/profile" },
    { done: projects.length >= 2, label: "Add 2 projects", to: "/build" },
  ];
  const done = steps.filter((s) => s.done).length;
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">Your career, step by step</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">Finish the basics, then apply.</p>
      </header>
      <section className={`${box} space-y-2`}>
        <h2 className="text-sm font-semibold">Basics: {done} of {steps.length} done</h2>
        <progress className="h-2 w-full" value={done} max={steps.length} aria-label="Career basics done" />
        {steps.map((s) => (
          <Link key={s.label} to={s.to} className="flex items-center gap-2 py-1 text-sm">
            <span aria-hidden="true">{s.done ? "✅" : "⬜"}</span>{s.label}
          </Link>
        ))}
        <div className="flex flex-wrap gap-2 pt-1">
          <Link to="/career?tab=resume" className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm">Build resume</Link>
          <Link to="/career?tab=interview" className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm">Practise interview</Link>
        </div>
      </section>
      <section className="grid gap-3 sm:grid-cols-3" aria-label="Choose your path">
        {PATHS.map((p) => (
          <button key={p.title} type="button" onClick={() => askAI(p.q)} className={`${box} text-left`}>
            <span className="text-2xl" aria-hidden="true">{p.icon}</span>
            <span className="mt-1 block text-sm font-semibold">{p.title}</span>
            <span className="block text-xs text-[var(--color-text-secondary)]">Get an AI plan</span>
          </button>
        ))}
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Official portals to apply</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {PORTALS.map((p) => (
            <a key={p.url} href={p.url} target="_blank" rel="noreferrer" className={box}>
              <span className="block text-sm font-semibold text-[var(--color-primary)]">{p.name} ↗</span>
              <span className="block text-xs text-[var(--color-text-secondary)]">{p.text}</span>
            </a>
          ))}
        </div>
        <p className="text-xs opacity-60">Check eligibility and last dates on the portal. Never pay anyone for a job or internship offer.</p>
      </section>
    </div>
  );
}
