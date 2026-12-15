import type { Assignment, Exam, Opportunity, Skill } from "../types";

export type NextAction = { title: string; detail: string; path: string; priority: number };

const daysUntil = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);

/** Built only from the student's own records. Nothing is invented: no data, no actions, just a prompt to add some. */
export function buildNextActions(input: {
  assignments: Assignment[]; exams: Exam[]; attendance: { subject: string; percentage: number; warning: boolean; classesRequired: number }[];
  skills: Skill[]; opportunities: Opportunity[]; hasSubjects: boolean;
}): NextAction[] {
  const out: NextAction[] = [];
  for (const a of input.assignments.filter((x) => x.status !== "completed" && x.deadline)) {
    const d = daysUntil(a.deadline);
    if (!Number.isNaN(d) && d <= 7) out.push({ title: a.title, detail: d < 0 ? `Overdue by ${-d} day${d === -1 ? "" : "s"}` : d === 0 ? "Due today" : `Due in ${d} day${d === 1 ? "" : "s"}`, path: "/learn", priority: d < 0 ? 0 : 1 });
  }
  for (const e of input.exams.filter((x) => x.date)) {
    const d = daysUntil(e.date);
    if (d >= 0 && d <= 14) out.push({ title: `Prepare for ${e.subject} ${e.type || "exam"}`, detail: d === 0 ? "Today" : `In ${d} day${d === 1 ? "" : "s"} (${e.date})`, path: "/learn", priority: 2 });
  }
  for (const r of input.attendance.filter((x) => x.warning)) out.push({ title: `Fix ${r.subject} attendance`, detail: `${r.percentage}% now. Attend the next ${r.classesRequired} lecture${r.classesRequired === 1 ? "" : "s"} in a row to reach 75%.`, path: "/learn", priority: 3 });
  const gap = [...input.skills].filter((s) => s.progress < s.target).sort((a, b) => (b.target - b.progress) - (a.target - a.progress))[0];
  if (gap) out.push({ title: `Improve ${gap.name}`, detail: `${gap.progress}% of your ${gap.target}% target`, path: "/grow", priority: 4 });
  const saved = input.opportunities.filter((o) => o.applicationStatus === "Saved" || o.applicationStatus === "Interested")[0];
  if (saved) out.push({ title: `Review ${saved.title}`, detail: `You saved this${saved.deadline ? `. Deadline: ${saved.deadline}` : ""}`, path: "/career?tab=opportunities", priority: 5 });
  if (!input.hasSubjects) out.push({ title: "Set up your semester", detail: "Add your subjects, classes and exam dates so Studify can plan for you.", path: "/learn", priority: 1 });
  return out.sort((a, b) => a.priority - b.priority).slice(0, 5);
}
