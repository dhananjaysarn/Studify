import FirstSteps from "../components/FirstSteps";
import { DueReminders } from "../components/StudyExtras";
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3, FileText, GraduationCap, Sparkles, TrendingUp } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import DailyPlan from "../components/DailyPlan";
import LifeCare from "../components/LifeCare";
import Card from "../components/Card";
import { Badge, ProgressBar } from "../components/ui";
import { useAcademicData } from "../hooks/useAcademicData";

import { buildNextActions } from "../utils/nextActions";
import { useAppContext } from "../context/AppContext";

const QUICK = [
  { icon: "📝", label: "Notes", to: "/learn?tab=notes" },
  { icon: "📄", label: "Exam papers", to: "/learn?tab=papers" },
  { icon: "🗓️", label: "Timetable", to: "/learn?tab=schedule" },
  { icon: "🧰", label: "Study tools", to: "/learn?tab=toolkit" },
  { icon: "💼", label: "Jobs", to: "/grow" },
  { icon: "✨", label: "Ask AI", to: "/ai-brain" },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { student, career, assignments, opportunities, skills, goals, studyMaterials, aiMessages, analytics, projects, tasks } = useAppContext();

  const pendingAssignments = assignments.filter((a) => a.status !== "completed");
  const avgSkillProgress = skills.length > 0
    ? Math.round(skills.reduce((s, sk) => s + sk.progress, 0) / skills.length)
    : 0;
  const savedOpps = opportunities.filter((o) => o.applicationStatus === "Saved" || o.applicationStatus === "Interested");
  const { academicProfile, exams, subjects, attendanceRecords } = useAcademicData();
  const nextActions = buildNextActions({ assignments, exams, attendance: attendanceRecords, skills, opportunities, hasSubjects: subjects.length > 0 });
  const firstSubject = subjects[0];
  const learningAvg = subjects.length ? Math.round(subjects.reduce((t, sub) => t + sub.progress, 0) / subjects.length) : 0;
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening";
  const recentMaterials = studyMaterials.slice(0, 3);

  const stats = [
    { title: "Attendance", value: `${analytics?.academic.attendance_rate ?? academicProfile.overallAttendance}%`, detail: academicProfile.overallAttendance >= 75 ? "On track" : academicProfile.overallAttendance === 0 ? "Add attendance in Learn" : "Below 75%", icon: GraduationCap, iconStyle: "bg-[var(--color-primary-soft)] text-[var(--color-primary)]" },
    { title: "Assignments", value: `${analytics ? analytics.assignments.total - analytics.assignments.completed : pendingAssignments.length}`, detail: "Need attention", icon: FileText, iconStyle: "bg-amber-100 text-amber-700" },
    { title: "Learning", value: `${analytics?.academic.progress ?? learningAvg}%`, detail: "Current progress", icon: BookOpen, iconStyle: "bg-[var(--color-success-soft)] text-[var(--color-success)]" },
    { title: "Skills", value: `${analytics?.career.skill_readiness ?? avgSkillProgress}%`, detail: "Career readiness", icon: TrendingUp, iconStyle: "bg-[var(--color-primary-soft)] text-[var(--color-primary)]" },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">Student Dashboard</p>
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--color-text)] sm:text-4xl">{greeting}, {(student?.name || "Student").split(" ")[0]} 👋</h1>
          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">{student.course} · Semester {student.semester} · Target: {student.targetRole}</p>
        </div>
        <div className="flex w-fit items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 shadow-sm">
          <CalendarDays size={16} className="text-[var(--color-text-muted)]" />
          <span className="text-sm font-medium text-[var(--color-text-secondary)]">{today}</span>
        </div>
      </section>

      <nav aria-label="Quick actions" className="grid grid-cols-3 gap-3 lg:grid-cols-6">
        {QUICK.map((q) => (
          <Link key={q.label} to={q.to} className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-center text-sm font-semibold hover:border-[var(--color-primary)]">
            <span className="text-2xl" aria-hidden="true">{q.icon}</span>
            {q.label}
          </Link>
        ))}
      </nav>
      <FirstSteps />
      <DailyPlan />
      <DueReminders />
      <details>
        <summary className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm font-semibold">More: progress, wellbeing and schedule</summary>
        <div className="mt-4 space-y-6">
      <LifeCare />
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.iconStyle}`}><Icon size={18} /></div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[var(--color-text-muted)]">{stat.title}</p>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <p className="text-xl font-semibold tracking-tight text-[var(--color-text)]">{stat.value}</p>
                    <span className="hidden text-[11px] text-[var(--color-text-muted)] sm:inline">{stat.detail}</span>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </section>

      <section aria-label="Progress snapshot" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { title: "Skill readiness", value: `${skills.length ? Math.round(skills.reduce((t, sk) => t + sk.progress, 0) / skills.length) : 0}%`, detail: skills.length ? `${skills.length} skill${skills.length === 1 ? "" : "s"} tracked` : "Add skills in Profile" },
          { title: "Active projects", value: String(projects.filter((pr) => pr.status !== "Completed").length), detail: `${projects.length} total` },
          { title: "Goals on track", value: `${goals.filter((g) => g.status === "on_track").length}/${goals.length}`, detail: goals.length ? "Keep going" : "Set a goal in Grow" },
          { title: "Tasks today", value: `${tasks.filter((t) => t.completed).length} done · ${tasks.filter((t) => !t.completed).length} pending`, detail: tasks.length ? "" : "Add tasks in Grow" },
        ].map((c) => (
          <Card key={c.title} className="p-4">
            <p className="text-xs font-medium text-[var(--color-text-muted)]">{c.title}</p>
            <p className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">{c.value}</p>
            {c.detail && <p className="text-[11px] text-[var(--color-text-muted)]">{c.detail}</p>}
          </Card>))}
      </section>

      <section>
        <Card className="border-[var(--color-primary-soft)] bg-gradient-to-br from-[var(--color-primary-soft)]/80 via-[var(--color-surface)] to-[var(--color-primary-soft)]/50 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">What should I do next?</p><h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Keep your momentum going.</h2></div>
            <Sparkles size={18} className="text-[var(--color-primary)]" />
          </div>
          <div className="mt-4 space-y-3">
            {nextActions.map((action, i) => (
              <button key={action.title} type="button" onClick={() => navigate(action.path)} className="flex w-full items-center gap-3 rounded-xl bg-[var(--color-surface)]/80 p-3 text-left transition hover:bg-[var(--color-surface)] hover:shadow-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-xs font-bold text-[var(--color-primary)]">{i + 1}</span>
                <div className="min-w-0 flex-1"><p className="text-sm font-medium text-[var(--color-text)]">{action.title}</p><p className="text-xs text-[var(--color-text-secondary)]">{action.detail}</p></div>
                <ArrowRight size={16} className="shrink-0 text-[var(--color-text-muted)]" />
              </button>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-5">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><BookOpen size={16} /></div>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Continue Learning</span>
              </div>
              <h2 className="mt-4 text-lg font-semibold tracking-tight text-[var(--color-text)]">{firstSubject?.name ?? "No subjects yet"}</h2>
              <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">{firstSubject?.currentTopic || (firstSubject ? "" : "Add your subjects in Learn to track progress here.")}</p>
            </div>
            <span className="text-sm font-semibold text-[var(--color-text-secondary)]">{firstSubject?.progress ?? 0}%</span>
          </div>
          <div className="mt-6"><ProgressBar value={firstSubject?.progress ?? 0} /></div>
          <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3.5">
            <div><p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Next topic</p><p className="mt-1 text-sm font-medium text-[var(--color-text)]">{(firstSubject?.nextAction ?? "")}</p></div>
          </div>
        </Card>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--color-border-soft)] px-5 py-4">
            <div><p className="text-xs font-medium text-[var(--color-text-muted)]">YOUR SCHEDULE</p><h2 className="mt-1 text-base font-semibold text-[var(--color-text)]">Upcoming</h2></div>
            <button type="button" onClick={() => navigate("/learn")} className="text-xs font-medium text-indigo-600">View all</button>
          </div>
          {pendingAssignments.slice(0, 2).map((item, index) => (
            <div key={item.id} className={`flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 ${index !== 1 ? "border-b border-[var(--color-border-soft)]" : ""}`}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-[var(--color-text-secondary)]"><FileText size={17} /></div>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-[var(--color-text)]">{item.title}</p><p className="mt-0.5 text-xs text-[var(--color-text-muted)]">Assignment · {item.deadline}</p></div>
              <Clock3 size={15} className="text-[var(--color-text-muted)]" />
            </div>
          ))}
          {exams.slice(0, 1).map((item) => (
            <div key={item.id} className="flex items-center gap-3 border-t border-[var(--color-border-soft)] px-5 py-3.5 hover:bg-slate-50">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600"><GraduationCap size={17} /></div>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-[var(--color-text)]">{item.subject} Exam</p><p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{item.date}, {item.time}</p></div>
            </div>
          ))}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div><p className="text-xs font-medium text-[var(--color-text-muted)]">THIS WEEK</p><h2 className="mt-1 text-base font-semibold text-[var(--color-text)]">Your progress</h2></div>
            <TrendingUp size={18} className="text-indigo-500" />
          </div>
          <div className="mt-6 space-y-4">
            <div><div className="mb-1.5 flex justify-between"><span className="text-xs text-[var(--color-text-secondary)]">Academic</span><span className="text-xs font-semibold text-[var(--color-text-secondary)]">{academicProfile.overallAttendance}%</span></div><ProgressBar value={academicProfile.overallAttendance} /></div>
            <div><div className="mb-1.5 flex justify-between"><span className="text-xs text-[var(--color-text-secondary)]">Career readiness</span><span className="text-xs font-semibold text-[var(--color-text-secondary)]">{career.readiness}%</span></div><ProgressBar value={career.readiness} tone="violet" /></div>
            <div><div className="mb-1.5 flex justify-between"><span className="text-xs text-[var(--color-text-secondary)]">Skills</span><span className="text-xs font-semibold text-[var(--color-text-secondary)]">{avgSkillProgress}%</span></div><ProgressBar value={avgSkillProgress} /></div>
          </div>
          <div className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-3">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <p className="text-xs font-medium text-emerald-700">{goals.filter((g) => g.status === "on_track").length} goals on track this week.</p>
          </div>
        </Card>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-[var(--color-text-muted)]">DISCOVER</p>
          <h2 className="mt-1 font-semibold text-[var(--color-text)]">Opportunities for you</h2>
          <div className="mt-3 space-y-2">
            {savedOpps.slice(0, 2).map((o) => (
              <div key={o.id} className="rounded-lg bg-slate-50 p-3">
                <p className="text-sm font-medium text-[var(--color-text)]">{o.title}</p>
                <p className="text-xs text-[var(--color-text-muted)]">{o.match}% match · {o.deadline}</p>
              </div>
            ))}
          </div>
          <Link to="/career?tab=opportunities" className="mt-3 inline-flex text-sm font-medium text-indigo-600">Explore all →</Link>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[var(--color-text-muted)]">STUDY MATERIALS</p>
          <h2 className="mt-1 font-semibold text-[var(--color-text)]">Recent materials</h2>
          <div className="mt-3 space-y-2">
            {recentMaterials.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                <p className="text-sm font-medium text-[var(--color-text)]">{m.title}</p>
                <Badge tone="indigo">{m.type}</Badge>
              </div>
            ))}
          </div>
          <Link to="/learn" className="mt-3 inline-flex text-sm font-medium text-indigo-600">Open library →</Link>
        </Card>
        <Card className="border-indigo-100 bg-gradient-to-r from-indigo-50/70 to-violet-50/60 p-5">
          <div className="flex items-center gap-2 text-indigo-700"><Sparkles size={16} /><span className="text-sm font-semibold">Student AI Brain</span></div>
          <p className="mt-2 text-sm text-[var(--color-text-secondary)]">{aiMessages.length ? "Continue your conversation" : "Ask your mentor to plan today or explain a topic."}</p>
          <Link to="/ai-brain" className="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700">Ask AI Brain</Link>
        </Card>
      </section>
        </div>
      </details>
    </div>
  );
}
