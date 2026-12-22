import { ArrowRight, BookOpen, Check, Play, Plus, Trash2 } from "lucide-react";
import Card from "../../components/Card";
import { Badge, Button, ProgressBar } from "../../components/ui";
import { type LearnPage } from "./useLearnPage";

export default function OverviewTab({ pg }: { pg: LearnPage }) {
  const { navigate, assignments, completeAssignment, deleteAssignment, sendAiMessage, academicProfile, attendanceRecords, exams, subjects, average, setTab, setAssignOpen, setSelectedSubject, focusAssignment } =
    pg;
  return (
    <>
      <section className="mb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--color-primary)] animate-pulse" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-primary-dark)]">Today&apos;s Focus</p>
            </div>
            <h2 className="mt-1.5 text-lg font-semibold leading-snug tracking-tight text-[var(--color-text)] sm:text-xl">{focusAssignment?.title ?? "All caught up!"}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--color-text-secondary)]">{focusAssignment?.description ?? "Review your roadmap or explore opportunities."}</p>
          </div>
          {focusAssignment ? (
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="indigo">{focusAssignment.progress}% complete</Badge>
              <Button onClick={() => navigate("/learn")}>
                Continue <ArrowRight size={15} />
              </Button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4 mb-6">
        {[
          ["Attendance", `${academicProfile.overallAttendance}%`, `Target: ${academicProfile.attendanceTarget}%`],
          ["Assignments", `${assignments.filter((a) => a.status !== "completed").length}`, "Need attention"],
          ["Upcoming exams", `${exams.length}`, "Start revision"],
          ["Average marks", average !== null ? `${average}%` : "–", average !== null ? "From your results" : "Add results below"],
        ].map(([label, value, note]) => (
          <Card key={label} className="p-4">
            <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--color-text)]">{value}</p>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{note}</p>
          </Card>
        ))}
      </section>

      {academicProfile.alerts.length > 0 && (
        <section className="mb-6">
          <div className="p-4 border-amber-100 bg-amber-50/40">
            <p className="text-xs font-semibold text-amber-800">Academic Alerts</p>
            <ul className="mt-2 space-y-1">
              {academicProfile.alerts.map((a) => (
                <li key={a} className="text-xs text-amber-700">
                  • {a}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section>
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">SUBJECT WORKSPACE</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">This semester</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 mb-8">
          {subjects.map((subject) => (
            <Card key={subject.id} className="p-5 cursor-pointer transition" onClick={() => setSelectedSubject(subject)}>
              <div className="flex items-start justify-between">
                <div className="flex h-8 w-8 items-center justify-center text-emerald-600">
                  <BookOpen size={18} />
                </div>
                <span className="text-xs text-[var(--color-text-muted)]">{subject.code}</span>
              </div>
              <h2 className="mt-4 font-semibold text-[var(--color-text)]">{subject.name}</h2>
              <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                {subject.faculty} · {subject.currentTopic}
              </p>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-[var(--color-text-muted)]">Syllabus</span>
                  <span className="font-medium text-[var(--color-text-secondary)]">{subject.progress}%</span>
                </div>
                <ProgressBar value={subject.progress} />
              </div>
              <div className="mt-5 flex justify-between border-t border-[var(--color-border-soft)] pt-3 text-xs">
                <span className="text-[var(--color-text-muted)]">Attendance</span>
                <span className={subject.attendance < 75 ? "font-semibold text-amber-600" : "font-semibold text-emerald-600"}>{subject.attendance}%</span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">ATTENDANCE</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Subject-wise breakdown</h2>
        <div className="grid gap-3 md:grid-cols-2 mb-8">
          {attendanceRecords.map((rec) => (
            <Card key={rec.subjectId} className={`p-4 ${rec.warning ? "border-amber-200" : ""}`}>
              <div className="flex justify-between">
                <span className="text-sm font-medium text-[var(--color-text)]">{rec.subject}</span>
                <span className={`text-sm font-semibold ${rec.warning ? "text-amber-600" : "text-emerald-600"}`}>{rec.percentage}%</span>
              </div>
              <ProgressBar value={rec.percentage} tone={rec.warning ? "amber" : "emerald"} />
              <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                {rec.attended}/{rec.total} classes · {rec.warning ? `${rec.classesRequired} more required` : "On track"}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2 mb-8">
        <div>
          <div className="flex items-center justify-between pb-4">
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">ASSIGNMENTS</p>
              <h2 className="mt-1 font-semibold text-[var(--color-text)]">Deadlines</h2>
            </div>
            <button type="button" onClick={() => setAssignOpen(true)}>
              <Plus size={14} />
              Add
            </button>
          </div>
          {assignments.map((item) => (
            <div key={item.id} className="flex items-center gap-3 py-3 border-b border-[var(--color-border-soft)] last:border-0">
              <button
                type="button"
                onClick={() => completeAssignment(item.id)}
                aria-label="Mark complete"
                className={`flex h-6 w-6 items-center justify-center rounded-full border ${item.status === "completed" ? "border-emerald-500 bg-emerald-500 text-white" : "border-[var(--color-border)]"}`}
              >
                {item.status === "completed" && <Check size={14} />}
              </button>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium ${item.status === "completed" ? "text-[var(--color-text-muted)] line-through" : "text-[var(--color-text)]"}`}>{item.title}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {item.subject} · {item.deadline || "No deadline"}
                </p>
              </div>
              <Badge tone={item.priority === "high" ? "amber" : "slate"}>{item.priority}</Badge>
              <button
                type="button"
                aria-label={`Delete ${item.title}`}
                onClick={() => {
                  if (confirm(`Delete ${item.title}?`)) void deleteAssignment(item.id);
                }}
                className="rounded-md p-1 text-[var(--color-text-muted)] hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <div>
          <p className="text-xs text-[var(--color-text-muted)]">UPCOMING EXAMS</p>
          <h2 className="mt-1 font-semibold text-[var(--color-text)]">Preparation tracker</h2>
          <div className="mt-4 space-y-4">
            {exams.map((item) => (
              <div key={item.id} className="py-3 border-b border-[var(--color-border-soft)] last:border-0">
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium text-[var(--color-text)]">{item.subject}</span>
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {item.date}, {item.time}
                  </span>
                </div>
                <ProgressBar value={item.progress} tone="amber" />
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {item.type} · {item.syllabus.join(", ")}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sendAiMessage(`Help me prepare for my ${item.subject} ${item.type} exam covering: ${item.syllabus.join(", ")}`);
                      navigate("/ai-brain");
                    }}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                  >
                    Prepare with AI →
                  </button>
                </div>
              </div>
            ))}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-soft)] pt-3">
              <button type="button" onClick={() => setTab("papers")} className="text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary)] flex items-center gap-1">
                <Play size={12} /> Practice Question Papers →
              </button>
              <button
                type="button"
                onClick={() => {
                  sendAiMessage("Create an exam preparation revision plan for upcoming mid-term exams");
                  navigate("/ai-brain");
                }}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                AI Revision plan →
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
