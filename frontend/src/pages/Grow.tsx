import ThemedSelect from "../components/ui/ThemedSelect";
import ThemedDateTimePicker from "../components/ui/ThemedDateTimePicker";
import { Award, Check, CirclePlay, FolderKanban, Plus, RotateCcw, BookOpen, Sparkles, Trash2 } from "lucide-react";


import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Modal from "../components/Modal";
import { Badge, Button, ProgressBar, SectionHeading } from "../components/ui";
import { useAppContext } from "../context/AppContext";
import LiveFeed from "../components/LiveFeed";
import { growFeeds } from "../data/liveFeedDefs";
import GrowTools, { logFocusMinutes } from "../components/GrowTools";
import type { GoalCategory, Priority, ProductivityTask } from "../types";

export default function Grow() {
  const navigate = useNavigate();
  const {
    skills, certifications, updateSkill, goals, addGoal, updateGoal, completeGoal, roadmap,
    toggleRoadmapItem, projects, tasks, toggleTask, addTask, deleteTask, deleteGoal, student, sendAiMessage, showToast,
  } = useAppContext();

  const [preset, setPreset] = useState(() => Number(localStorage.getItem("studify.focusMin")) || 25);
  const [focus, setFocus] = useState(preset * 60);
  const [focusText, setFocusText] = useState(String(preset));
  const [running, setRunning] = useState(false);
  const [onBreak, setOnBreak] = useState(false);
  const [breakMin, setBreakMin] = useState(() => Number(localStorage.getItem("studify.breakMin")) || 5);
  const [goalOpen, setGoalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskSaving, setTaskSaving] = useState(false);
  const [goalSaving, setGoalSaving] = useState(false);
  const [newGoal, setNewGoal] = useState({ title: "", category: "technical" as GoalCategory, priority: "medium" as Priority, timeframe: "This month", deadline: "" });
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<ProductivityTask["priority"]>("medium");
  const intervalRef = useRef<number | null>(null);

  const minutes = `${String(Math.floor(focus / 60)).padStart(2, "0")}:${String(focus % 60).padStart(2, "0")}`;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const skillGaps = skills.filter((sk) => sk.progress < sk.target).map((sk) => ({
    skill: sk.name, required: sk.target, current: sk.progress,
    priority: (sk.target - sk.progress >= 30 ? "high" : "medium") as "high" | "medium",
    recommendation: `Practise ${sk.name} for 30 minutes daily and ask the AI assistant for a ${sk.name} roadmap.`,
  })).sort((a, b) => (b.required - b.current) - (a.required - a.current));
  const avgSkill = skills.length ? Math.round(skills.reduce((s, sk) => s + sk.progress, 0) / skills.length) : 0;

  useEffect(() => {
    if (running) {
      intervalRef.current = window.setInterval(() => {
        setFocus((v) => {
          if (v <= 1) {
            setRunning(false);
            if (onBreak) {
              setOnBreak(false);
              showToast("Break over. Ready to focus again?");
            } else {
              showToast("Pomodoro session completed! Great job!");
              logFocusMinutes(preset);
            }
            return preset * 60;
          }
          return v - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running, showToast, preset, onBreak]);

  function chooseFocus(m: number) {
    setFocusText(String(m));
    setPreset(m);
    setFocus(m * 60);
    localStorage.setItem("studify.focusMin", String(m));
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title || taskSaving) return;
    setTaskSaving(true);
    try {
      if (!await addTask(title, newTaskPriority)) return;
      setNewTaskTitle("");
      setNewTaskPriority("medium");
      setTaskModalOpen(false);
      showToast("Productivity task added");
    } finally {
      setTaskSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--color-primary)]">Grow</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--color-text)] sm:text-4xl">Growth & productivity OS</h1>
          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">Target: {student.targetRole} · Turn skill gaps into career-ready evidence.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setTaskModalOpen(true)}>
            <Plus size={15} /> Add Task
          </Button>
          <Button onClick={() => setGoalOpen(true)}>
            <Plus size={15} /> New Goal
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          ["Skill readiness", `${avgSkill}%`, `Target: ${student.targetRole}`],
          ["Active projects", `${projects.filter((p) => p.status !== "Completed").length}`, "Portfolio evidence"],
          ["Goals on track", `${goals.filter((g) => g.status === "on_track" || g.status === "in_progress").length}`, "This semester"],
          ["Tasks today", `${completedTasks}/${tasks.length}`, "Completed"],
        ].map(([label, value, note]) => (
          <Card key={label} className="p-4">
            <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
            <p className="mt-2 text-xl font-semibold text-[var(--color-text)]">{value}</p>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{note}</p>
          </Card>
        ))}
      </section>

      <section aria-labelledby="grow-live" className="space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--color-primary)]">Live for you</p>
          <h2 id="grow-live" className="mt-1 text-xl font-semibold tracking-tight text-[var(--color-text)]">Openings, practice and reading matched to {student.targetRole || "your goal"}</h2>
        </div>
        <LiveFeed feeds={growFeeds(skills.map((sk) => sk.name), student.targetRole)} />
      </section>

      <GrowTools />

      <section className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <Card className="p-5">
          <SectionHeading eyebrow="SKILL OS" title="Skills & target proficiency" />
          <div className="mt-4 space-y-4">
            {skills.map((skill) => (
              <div key={skill.id} className="mb-4">
                <div className="mb-1 flex justify-between">
                  <div>
                    <span className="text-sm font-medium text-[var(--color-text-secondary)]">{skill.name}</span>
                    <span className="ml-2 text-xs text-[var(--color-text-muted)]">{skill.level} · {skill.category}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--color-text-secondary)]">{skill.progress}%</span>
                    <button
                      type="button"
                      onClick={() => updateSkill(skill.id, Math.min(100, skill.progress + 5))}
                      className="text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)]"
                      title="Practice and log progress (+5%)"
                    >
                      +5%
                    </button>
                  </div>
                </div>
                <ProgressBar value={skill.progress} tone={skill.progress < skill.target ? "amber" : "indigo"} />
                {skill.progress < skill.target && (
                  <p className="mt-1 text-xs text-amber-600">Target: {skill.target}% · {skill.evidence ?? "Add project evidence"}</p>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between pb-3">
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">FOCUS SESSION</p>
              <h2 className="font-semibold text-[var(--color-text)]">Pomodoro Timer</h2>
            </div>
            <button
              type="button"
              onClick={() => { setRunning(false); setOnBreak(false); setFocus(preset * 60); }}
              className="text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]"
              title="Reset timer"
              aria-label="Reset timer"
            >
              <RotateCcw size={15} />
            </button>
          </div>
          <p className="mt-6 text-center text-4xl font-semibold tracking-tight text-[var(--color-text)]">{minutes}</p>
          <div className="mt-3 flex justify-center gap-1.5">
            {[15, 25, 45, 60].map((m) => (
              <button key={m} type="button" disabled={running || onBreak} onClick={() => chooseFocus(m)}
                className={`rounded-full border px-3 py-1 text-xs disabled:opacity-40 ${preset === m ? "bg-[var(--color-primary)] text-white" : ""}`}>{m}m</button>))}
          </div>
          <p className="mt-2 text-center text-xs text-[var(--color-text-secondary)]">{onBreak ? "Break time. Relax, focus starts when you choose after the break." : `${preset}-minute deep focus session. Finished sessions are logged below.`}</p>
          <label className="mt-3 flex items-center justify-center gap-2 text-sm">
            Focus
            <input type="number" min={1} max={180} value={focusText} disabled={running || onBreak} aria-label="Focus minutes"
              onChange={(e) => {
                const v = Math.min(180, Math.floor(Number(e.target.value) || 0));
                if (v >= 1) chooseFocus(v); else setFocusText("");
              }}
              onBlur={() => setFocusText(String(preset))}
              className="w-20 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-center disabled:opacity-40" />
            minutes
          </label>
          <label className="mt-3 flex items-center justify-center gap-2 text-sm">
            Break
            <input type="number" min={1} max={60} value={breakMin || ""} disabled={onBreak} aria-label="Break minutes"
              onChange={(e) => {
                const v = Math.min(60, Math.max(0, Math.floor(Number(e.target.value) || 0)));
                setBreakMin(v);
                if (v) localStorage.setItem("studify.breakMin", String(v));
              }}
              className="w-20 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-center disabled:opacity-40" />
            minutes
          </label>
          <div className="mt-6 flex gap-2">
            <Button className="flex-1" onClick={() => setRunning(!running)}>
              <CirclePlay size={16} />{onBreak ? running ? "Pause break" : "Resume break" : running ? "Pause focus" : "Start focus"}
            </Button>
            {onBreak ? (
              <Button variant="secondary" onClick={() => { setOnBreak(false); setRunning(false); setFocus(preset * 60); }}>End break</Button>
            ) : (
              <Button variant="secondary" disabled={!breakMin} onClick={() => { setOnBreak(true); setFocus(breakMin * 60); setRunning(true); }}>Take break</Button>
            )}
          </div>
        </Card>
      </section>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">Skill Gap Analysis</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Gaps identified for {student.targetRole}</h2>
          </div>
          <Button
            onClick={() => {
              sendAiMessage(`Analyze my skill gaps for ${student.targetRole} and recommend optimal learning steps`);
              navigate("/ai-brain");
            }}
          >
            <Sparkles size={14} /> AI Skill Consultation
          </Button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {skillGaps.map((gap) => (
            <div key={gap.skill} className="rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface)] p-3.5 shadow-sm">
              <div className="flex justify-between">
                <span className="font-semibold text-[var(--color-text)]">{gap.skill}</span>
                <Badge tone={gap.priority === "high" ? "amber" : "indigo"}>{gap.priority} priority</Badge>
              </div>
              <div className="mt-2 flex gap-4 text-xs text-[var(--color-text-secondary)]">
                <span>Current: <strong>{gap.current}%</strong></span>
                <span>Required: <strong>{gap.required}%</strong></span>
                <span className="ml-auto text-amber-600 font-semibold">{gap.required - gap.current}% gap</span>
              </div>
              <div className="mt-1.5"><ProgressBar value={gap.current} tone="amber" /></div>
              <p className="mt-2 text-xs text-[var(--color-text-secondary)] leading-relaxed">{gap.recommendation}</p>

              <div className="mt-3 flex items-center justify-between border-t border-[var(--color-border-soft)] pt-2.5">
                <button
                  type="button"
                  onClick={() => navigate("/career?tab=opportunities")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)] hover:underline"
                >
                  <BookOpen size={13} /> Find matching course →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sendAiMessage(`How do I practice ${gap.skill} to reach ${gap.required}% for ${student.targetRole}?`);
                    navigate("/ai-brain");
                  }}
                  className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:underline"
                >
                  Ask AI Tutor
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeading eyebrow="ROADMAP" title="Career milestones" />
          <div className="mt-4 space-y-3">
            {roadmap.map((item, index) => {
              const done = item.status === "Completed";
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleRoadmapItem(item.id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-[var(--color-border-soft)] p-3 text-left transition hover:bg-[var(--color-surface-soft)]"
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    done ? "bg-emerald-500 text-white" : item.status === "Current" ? "bg-indigo-100 text-[var(--color-primary)]" : "bg-slate-100 text-[var(--color-text-secondary)]"
                  }`}>
                    {done ? <Check size={14} /> : index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--color-text)]">{item.title}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {done ? "Completed" : item.status}
                      {item.resources ? ` · Resource: ${item.resources[0]}` : ""}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[var(--color-primary)]">
                    {done ? "Completed" : "Toggle"}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <SectionHeading eyebrow="GOALS" title="Active learning goals" />
            <Button onClick={() => setGoalOpen(true)}>
              <Plus size={14} /> Add Goal
            </Button>
          </div>
          <div className="mt-4 space-y-3">
            {goals.map((goal) => (
              <div key={goal.id} className="rounded-xl border border-[var(--color-border-soft)] p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[var(--color-text)]">{goal.title}</p>
                  <div className="flex items-center gap-2">
                    <Badge tone="indigo">{goal.category}</Badge>
                    {goal.status !== "completed" ? (
                      <button
                        type="button"
                        onClick={() => completeGoal(goal.id)}
                        className="text-xs font-medium text-emerald-700 hover:text-emerald-600"
                      >
                        Complete
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-emerald-600">Done</span>
                    )}
                    <button type="button" aria-label={`Delete ${goal.title}`} onClick={() => { if (confirm(`Delete ${goal.title}?`)) void deleteGoal(goal.id); }} className="rounded-md p-1 text-[var(--color-text-muted)] hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">{goal.timeframe}{goal.deadline ? ` · by ${goal.deadline}` : ""} · Status: {goal.status}</p>
                <div className="mt-2"><ProgressBar value={goal.progress} /></div>
                {goal.status !== "completed" && (
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    <button type="button" className="rounded-lg border px-2 py-0.5" onClick={() => void updateGoal(goal.id, { progress: Math.max(0, goal.progress - 10) })}>−10%</button>
                    <input key={goal.progress} type="range" min={0} max={100} defaultValue={goal.progress} className="min-w-0 flex-1" onPointerUp={(e) => void updateGoal(goal.id, { progress: Number(e.currentTarget.value) })} onKeyUp={(e) => void updateGoal(goal.id, { progress: Number(e.currentTarget.value) })} aria-label={`Progress for ${goal.title}`} />
                    <button type="button" className="rounded-lg border px-2 py-0.5" onClick={() => void updateGoal(goal.id, { progress: Math.min(100, goal.progress + 10) })}>+10%</button>
                  </div>)}
              </div>
            ))}
          </div>
        </Card>
      </section>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">Productivity</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Daily task checklist</h2>
          </div>
          <Button onClick={() => setTaskModalOpen(true)}>
            <Plus size={14} /> Add task
          </Button>
        </div>
        <div className="mt-4 space-y-2">
          {tasks.map((task) => (
            <div key={task.id} className="flex items-center gap-2 rounded-xl border border-[var(--color-border-soft)] p-2 transition hover:bg-[var(--color-surface-soft)]">
              <button
                type="button"
                onClick={() => void toggleTask(task.id)}
                role="checkbox"
                aria-checked={task.completed}
                className="flex min-w-0 flex-1 items-center gap-3 p-1 text-left"
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                  task.completed ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white"
                }`}>
                  {task.completed && <Check size={12} />}
                </span>
                <span className={`flex-1 text-sm ${task.completed ? "text-[var(--color-text-muted)] line-through" : "text-[var(--color-text-secondary)] font-medium"}`}>
                  {task.title}
                </span>
                {task.dueDate && <span className="text-xs text-[var(--color-text-muted)]">{task.dueDate}</span>}
                <Badge tone={task.priority === "high" ? "amber" : "slate"}>{task.priority}</Badge>
              </button>
              <button type="button" aria-label={`Delete ${task.title}`} onClick={() => { if (confirm(`Delete ${task.title}?`)) void deleteTask(task.id); }} className="rounded-md p-2 text-[var(--color-text-muted)] hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeading eyebrow="PROJECTS" title="Portfolio evidence" />
          <div className="mt-4 space-y-3">
            {projects.map((project) => (
              <div key={project.id} className="rounded-xl border border-[var(--color-border-soft)] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FolderKanban size={16} className="text-[var(--color-primary)]" />
                    <h3 className="font-semibold text-[var(--color-text)]">{project.name}</h3>
                  </div>
                  <Badge tone={project.status === "Completed" ? "emerald" : "indigo"}>{project.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-[var(--color-text-secondary)] leading-relaxed">{project.description}</p>
                <p className="mt-2 text-xs text-[var(--color-text-muted)] font-medium">Role: {project.role} · {project.technologies.join(" · ")}</p>
                <div className="mt-3"><ProgressBar value={project.progress} /></div>
                <div className="mt-3 flex items-center justify-between text-xs text-[var(--color-text-muted)] border-t border-[var(--color-border-soft)] pt-2.5">
                  <span>{project.status}</span>
                  {project.links?.[0] && (
                    <a href={project.links[0].url} target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] hover:underline">
                      {project.links[0].label} →
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeading eyebrow="CREDENTIALS" title="Certifications" />
          <div className="mt-4 space-y-3">
            {certifications.map((cert) => (
              <div key={cert.id} className="rounded-xl border border-[var(--color-border-soft)] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award size={16} className="text-amber-600" />
                    <h3 className="font-semibold text-[var(--color-text)]">{cert.name}</h3>
                  </div>
                  <Badge tone={cert.status === "Completed" ? "emerald" : "amber"}>{cert.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{cert.issuer} · {cert.status}</p>
                <div className="mt-3"><ProgressBar value={cert.progress} tone="amber" /></div>
                <div className="mt-3 flex items-center justify-between text-xs text-[var(--color-text-muted)] border-t border-[var(--color-border-soft)] pt-2.5">
                  <span>{cert.date ?? "In progress"}</span>
                  {cert.officialUrl && (
                    <a href={cert.officialUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] hover:underline">
                      Credential →
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Add Task Modal */}
      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Add Productivity Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label htmlFor="task-title" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Task Title</label>
            <input
              id="task-title"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="e.g. Read Docker Compose documentation chapter 2"
              className="w-full rounded-xl border border-slate-200 p-2.5 text-sm outline-none focus:border-indigo-400"
            />
          </div>
          <div>
            <label htmlFor="task-priority" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Priority</label>
            <ThemedSelect
              id="task-priority"
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as ProductivityTask["priority"])}
              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm outline-none"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </ThemedSelect>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setTaskModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={taskSaving}>{taskSaving ? "Saving..." : "Create Task"}</Button>
          </div>
        </form>
      </Modal>

      {/* Create Goal Modal */}
      <Modal open={goalOpen} onClose={() => setGoalOpen(false)} title="Create learning goal">
        <div className="space-y-3">
          <input
            value={newGoal.title}
            onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
            placeholder="e.g. Finish Docker containerization course"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
          />
          <ThemedSelect
            value={newGoal.category}
            onChange={(e) => setNewGoal({ ...newGoal, category: e.target.value as GoalCategory })}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
          >
            <option value="academic">Academic</option>
            <option value="technical">Technical</option>
            <option value="personal">Personal</option>
            <option value="career">Career</option>
          </ThemedSelect>
          <div className="grid grid-cols-2 gap-2">
            <ThemedSelect value={newGoal.priority} onChange={(e) => setNewGoal({ ...newGoal, priority: e.target.value as Priority })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none">
              <option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option>
            </ThemedSelect>
            <ThemedSelect value={newGoal.timeframe} onChange={(e) => setNewGoal({ ...newGoal, timeframe: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none">
              {["This week", "This month", "This semester", "This year"].map((t) => <option key={t}>{t}</option>)}
            </ThemedSelect>
            <div className="col-span-2"><ThemedDateTimePicker type="date" value={newGoal.deadline} onChange={(deadline) => setNewGoal({ ...newGoal, deadline })} aria-label="Deadline (optional)" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setGoalOpen(false)}>Cancel</Button>
            <Button
              disabled={goalSaving}
              onClick={async () => {
                if (!newGoal.title.trim() || goalSaving) return;
                setGoalSaving(true);
                try {
                  if (!await addGoal({
                    title: newGoal.title.trim(),
                    category: newGoal.category,
                    timeframe: newGoal.timeframe,
                    ...(newGoal.deadline ? { deadline: newGoal.deadline } : {}),
                    progress: 0,
                    status: "not_started",
                    priority: newGoal.priority,
                  })) return;
                  setNewGoal({ title: "", category: "technical", priority: "medium", timeframe: "This month", deadline: "" });
                  setGoalOpen(false);
                  showToast("Goal created");
                } finally {
                  setGoalSaving(false);
                }
              }}
            >
              {goalSaving ? "Saving..." : "Create Goal"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
