import { CalendarDays, Flag, MessageSquare, Send, Sparkles, Trash2, UserPlus, Users, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import FilesTab from "./FilesTab";
import HackathonTab from "./HackathonTab";
import { useCallback, useEffect, useState } from "react";
import {
  PLAN_SECTIONS, errorText, teamApi,
  type Comment, type Invite, type Member, type Milestone, type PlanData, type TaskStatus, type TeamProject, type TeamTask,
} from "../../services/teamwork";

const field = "rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]";
const btn = "rounded-lg bg-[var(--color-primary)] px-3 py-2 text-sm font-medium text-white disabled:opacity-50";
const ghost = "rounded-lg border border-[var(--color-border)] px-2.5 py-1 text-xs";
const COLUMNS: { id: TaskStatus; label: string }[] = [{ id: "todo", label: "To do" }, { id: "doing", label: "In progress" }, { id: "done", label: "Done" }];
const MILESTONE_STATUS = ["Planned", "In progress", "Done"] as const;
type Tab = "tasks" | "milestones" | "plan" | "files" | "hackathons" | "team" | "discussion";

export default function ProjectWorkspace({ projectId, onClose, onChanged }: { projectId: number; onClose: () => void; onChanged: () => void }) {
  const [tab, setTab] = useState<Tab>("tasks");
  const [project, setProject] = useState<TeamProject | null>(null);
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const p = await teamApi.project(projectId);
      if (!p) throw new Error("Project not found.");
      const [t, m, mem, c, inv] = await Promise.all([
        teamApi.tasks(projectId), teamApi.milestones(projectId), teamApi.members(projectId), teamApi.comments(projectId),
        p.role === "owner" ? teamApi.invitesForProject(projectId) : Promise.resolve([] as Invite[]),
      ]);
      setProject(p); setTasks(t); setMilestones(m); setMembers(mem ?? []); setComments(c); setInvites(inv); setError("");
    } catch (e) { setError(errorText(e)); }
    finally { setLoading(false); }
  }, [projectId]);

  useEffect(() => { setLoading(true); void reload(); }, [reload]);

  async function run(action: () => Promise<unknown>, refreshParent = true) {
    try { setError(""); await action(); await reload(); if (refreshParent) onChanged(); }
    catch (e) { setError(errorText(e)); }
  }

  if (loading) return <section className="rounded-2xl border p-5 text-sm" role="status">Loading project…</section>;
  if (!project) return <section className="rounded-2xl border p-5 text-sm" role="alert">{error || "Project not found."}<button className={`${ghost} ml-3`} onClick={onClose}>Close</button></section>;
  const isOwner = project.role === "owner";
  const team = members.map((m) => m.user);

  return (
    <section aria-label="Project workspace" className="space-y-4 rounded-2xl border border-[var(--color-border)] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{project.name}</h2>
          <p className="text-xs opacity-70">{isOwner ? "You own this project" : `Owner: ${project.owner.name}`} · {project.member_count} {project.member_count === 1 ? "person" : "people"} · {project.task_done}/{project.task_total} tasks done</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close workspace" className={ghost}><X size={14} className="inline" /> Close</button>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--color-border)]"><div className="h-full rounded-full bg-[var(--color-primary)] transition-all" style={{ width: `${project.progress}%` }} /></div>
      {error && <p role="alert" className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">{error}</p>}

      <div role="tablist" className="flex flex-wrap gap-2">
        {([["tasks", "Tasks"], ["milestones", "Milestones"], ["plan", "Plan"], ["files", "Files"], ["hackathons", "Hackathons"], ["team", "Team"], ["discussion", "Discussion"]] as [Tab, string][]).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-full border px-4 py-1.5 text-sm ${tab === id ? "bg-[var(--color-primary)] text-white" : ""}`}>{label}</button>
        ))}
      </div>

      {tab === "tasks" && <TasksTab {...{ project, tasks, milestones, team, run }} />}
      {tab === "milestones" && <MilestonesTab {...{ project, milestones, isOwner, run }} />}
      {tab === "plan" && <PlanTab project={project} />}
      {tab === "files" && <FilesTab project={project} />}
      {tab === "hackathons" && <HackathonTab project={project} />}
      {tab === "team" && <TeamTab {...{ project, members, invites, isOwner, run, onLeft: () => { onChanged(); onClose(); } }} />}
      {tab === "discussion" && <DiscussionTab {...{ project, comments, run }} />}
    </section>
  );
}

type Run = (action: () => Promise<unknown>, refreshParent?: boolean) => Promise<void>;

function TasksTab({ project, tasks, milestones, team, run }: { project: TeamProject; tasks: TeamTask[]; milestones: Milestone[]; team: { id: number; name: string }[]; run: Run }) {
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [milestone, setMilestone] = useState("");
  const [due, setDue] = useState("");
  const milestoneName = (id: number | null) => milestones.find((m) => m.id === id)?.title;
  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]">
        <input aria-label="Task title" placeholder="New task title" value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
        <select aria-label="Assign to" value={assignee} onChange={(e) => setAssignee(e.target.value)} className={field}>
          <option value="">Unassigned</option>{team.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select aria-label="Milestone" value={milestone} onChange={(e) => setMilestone(e.target.value)} className={field}>
          <option value="">No milestone</option>{milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
        <input aria-label="Due date" type="date" value={due} onChange={(e) => setDue(e.target.value)} className={field} />
        <button type="button" disabled={!title.trim()} className={btn} onClick={() => run(async () => {
          await teamApi.addTask({ project: project.id, title: title.trim(), assignee: assignee ? Number(assignee) : null, milestone: milestone ? Number(milestone) : null, due_date: due || null });
          setTitle(""); setAssignee(""); setMilestone(""); setDue("");
        })}>Add task</button>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = tasks.filter((t) => t.status === col.id);
          return (
            <div key={col.id} className="rounded-xl bg-[var(--color-surface)] p-3" aria-label={`${col.label} column`}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-70">{col.label} ({items.length})</p>
              <div className="space-y-2">
                {items.length === 0 && <p className="text-xs opacity-60">Nothing here.</p>}
                {items.map((t) => (
                  <article key={t.id} className="space-y-2 rounded-lg border border-[var(--color-border)] p-3 text-sm">
                    <p className="font-medium">{t.title}</p>
                    <p className="flex flex-wrap items-center gap-x-3 text-[11px] opacity-70">
                      {milestoneName(t.milestone) && <span className="inline-flex items-center gap-1"><Flag size={11} />{milestoneName(t.milestone)}</span>}
                      {t.due_date && <span className="inline-flex items-center gap-1"><CalendarDays size={11} />{t.due_date}</span>}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <select aria-label={`Assignee for ${t.title}`} value={t.assignee ?? ""} onChange={(e) => run(() => teamApi.updateTask(t.id, { assignee: e.target.value ? Number(e.target.value) : null }), false)} className={`${field} !py-1 text-xs`}>
                        <option value="">Unassigned</option>{team.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                      </select>
                      <select aria-label={`Status for ${t.title}`} value={t.status} onChange={(e) => run(() => teamApi.updateTask(t.id, { status: e.target.value as TaskStatus }))} className={`${field} !py-1 text-xs`}>
                        {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                      </select>
                      <button type="button" aria-label={`Delete task ${t.title}`} className="ml-auto text-red-500" onClick={() => { if (confirm(`Delete "${t.title}"?`)) void run(() => teamApi.deleteTask(t.id)); }}><Trash2 size={14} /></button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MilestonesTab({ project, milestones, isOwner, run }: { project: TeamProject; milestones: Milestone[]; isOwner: boolean; run: Run }) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  return (
    <div className="space-y-4">
      {isOwner ? (
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input aria-label="Milestone title" placeholder="New milestone, e.g. Working prototype" value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
          <input aria-label="Milestone due date" type="date" value={due} onChange={(e) => setDue(e.target.value)} className={field} />
          <button type="button" disabled={!title.trim()} className={btn} onClick={() => run(async () => { await teamApi.addMilestone({ project: project.id, title: title.trim(), due_date: due || null }); setTitle(""); setDue(""); })}>Add milestone</button>
        </div>
      ) : <p className="text-xs opacity-70">Only the project owner can change milestones.</p>}
      {milestones.length === 0 && <p className="rounded-xl border border-dashed p-4 text-sm opacity-70">No milestones yet. Break the project into 3 to 5 big steps.</p>}
      <ul className="space-y-2">
        {milestones.map((m) => {
          const pct = m.task_total ? Math.round((100 * m.task_done) / m.task_total) : m.status === "Done" ? 100 : 0;
          return (
            <li key={m.id} className="space-y-2 rounded-xl border border-[var(--color-border)] p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Flag size={14} /><span className="font-medium">{m.title}</span>
                {m.due_date && <span className="text-[11px] opacity-70">due {m.due_date}</span>}
                <span className="ml-auto text-[11px] opacity-70">{m.task_done}/{m.task_total} tasks</span>
                {isOwner ? (
                  <>
                    <select aria-label={`Status for milestone ${m.title}`} value={m.status} onChange={(e) => run(() => teamApi.updateMilestone(m.id, { status: e.target.value as Milestone["status"] }), false)} className={`${field} !py-1 text-xs`}>
                      {MILESTONE_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button type="button" aria-label={`Delete milestone ${m.title}`} className="text-red-500" onClick={() => { if (confirm(`Delete milestone "${m.title}"? Its tasks stay.`)) void run(() => teamApi.deleteMilestone(m.id), false); }}><Trash2 size={14} /></button>
                  </>
                ) : <span className="rounded-full border px-2 py-0.5 text-[11px]">{m.status}</span>}
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TeamTab({ project, members, invites, isOwner, run, onLeft }: { project: TeamProject; members: Member[]; invites: Invite[]; isOwner: boolean; run: Run; onLeft: () => void }) {
  const [identifier, setIdentifier] = useState("");
  return (
    <div className="space-y-4">
      {isOwner && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <input aria-label="Email or Studify ID" placeholder="Invite by email or Studify ID (STU-...)" value={identifier} onChange={(e) => setIdentifier(e.target.value)} className={`${field} min-w-[16rem] flex-1`} />
            <button type="button" disabled={!identifier.trim()} className={btn} onClick={() => run(async () => { await teamApi.invite(project.id, identifier.trim()); setIdentifier(""); }, false)}><UserPlus size={14} className="mr-1 inline" />Send invite</button>
          </div>
          <p className="text-[11px] opacity-70">They must already have a Studify account. Your teammate can find their Studify ID on their Profile page.</p>
        </div>
      )}
      <ul className="space-y-2" aria-label="Team members">
        {members.map((m) => (
          <li key={`${m.role}-${m.user.id}`} className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--color-border)] p-3 text-sm">
            <Users size={14} /><span className="font-medium">{m.user.name}</span>
            <span className="text-[11px] opacity-60">{m.user.personal_id}</span>
            <span className="rounded-full border px-2 py-0.5 text-[11px]">{m.role}</span>
            {m.role === "member" && (isOwner
              ? <button type="button" className={`${ghost} ml-auto text-red-500`} onClick={() => { if (confirm(`Remove ${m.user.name} from this project?`)) void run(() => teamApi.removeMember(m.id)); }}>Remove</button>
              : !isOwner && m.user.id !== project.owner.id && <button type="button" className={`${ghost} ml-auto`} onClick={() => { if (confirm("Leave this project?")) void run(async () => { await teamApi.removeMember(m.id); onLeft(); }, false); }}>Leave</button>)}
          </li>
        ))}
      </ul>
      {isOwner && invites.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-70">Waiting for an answer</p>
          <ul className="space-y-2">
            {invites.map((i) => (
              <li key={i.id} className="flex items-center gap-2 rounded-xl border border-dashed p-3 text-sm">
                <span>{i.invited_user_detail.name}</span><span className="text-[11px] opacity-60">{i.invited_user_detail.personal_id}</span>
                <button type="button" className={`${ghost} ml-auto`} onClick={() => run(() => teamApi.cancelInvite(i.id), false)}>Cancel invite</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function DiscussionTab({ project, comments, run }: { project: TeamProject; comments: Comment[]; run: Run }) {
  const [text, setText] = useState("");
  return (
    <div className="space-y-3">
      <ul className="max-h-96 space-y-2 overflow-y-auto" aria-label="Messages">
        {comments.length === 0 && <li className="rounded-xl border border-dashed p-4 text-sm opacity-70">No messages yet. Share an update or ask a question.</li>}
        {comments.map((c) => (
          <li key={c.id} className="rounded-xl border border-[var(--color-border)] p-3 text-sm">
            <p className="flex items-center gap-2 text-[11px] opacity-70"><MessageSquare size={11} /><span className="font-semibold">{c.author.name}</span>{new Date(c.created_at).toLocaleString()}
              {c.can_delete && <button type="button" aria-label="Delete message" className="ml-auto text-red-500" onClick={() => run(() => teamApi.deleteComment(c.id), false)}><Trash2 size={12} /></button>}</p>
            <p className="mt-1 whitespace-pre-line">{c.text}</p>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <textarea aria-label="Write a message" rows={2} placeholder="Write a message to your team" value={text} onChange={(e) => setText(e.target.value)} className={`${field} flex-1`} />
        <button type="button" disabled={!text.trim()} className={btn} onClick={() => run(async () => { await teamApi.addComment(project.id, text.trim()); setText(""); }, false)}><Send size={14} className="mr-1 inline" />Send</button>
      </div>
    </div>
  );
}

function PlanTab({ project }: { project: TeamProject }) {
  const navigate = useNavigate();
  const { sendAiMessage } = useAppContext();
  const [data, setData] = useState<PlanData>({});
  const [saved, setSaved] = useState<PlanData>({});
  const [state, setState] = useState<"loading" | "idle" | "saving" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    teamApi.plan(project.id)
      .then((p) => { if (!alive) return; setData(p?.data ?? {}); setSaved(p?.data ?? {}); setState("idle"); })
      .catch((e) => { if (alive) { setMessage(errorText(e)); setState("error"); } });
    return () => { alive = false; };
  }, [project.id]);

  const filled = PLAN_SECTIONS.filter((s) => (data[s.key] ?? "").trim()).length;
  const pct = Math.round((100 * filled) / PLAN_SECTIONS.length);
  const dirty = JSON.stringify(data) !== JSON.stringify(saved);

  async function save() {
    setState("saving"); setMessage("");
    try { const p = await teamApi.savePlan(project.id, data); setSaved(p?.data ?? data); setState("idle"); setMessage("Plan saved."); }
    catch (e) { setState("error"); setMessage(errorText(e)); }
  }
  function askAi() {
    const text = PLAN_SECTIONS.map((s) => `${s.label}: ${data[s.key]?.trim() || "(empty)"}`).join("\n");
    void sendAiMessage(`Act as a tough but friendly startup mentor. Review my plan for "${project.name}" and tell me the 3 biggest weaknesses and what to do first.\n\n${text}`);
    navigate("/ai-brain");
  }

  if (state === "loading") return <p role="status" className="text-sm opacity-70">Loading plan…</p>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-[10rem] flex-1">
          <p className="mb-1 text-xs opacity-70">Plan completeness: {filled}/{PLAN_SECTIONS.length} sections</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div>
        </div>
        <button type="button" onClick={askAi} disabled={filled === 0} className={ghost}><Sparkles size={12} className="mr-1 inline" />Get AI feedback</button>
        <button type="button" onClick={() => void save()} disabled={!dirty || state === "saving"} className={btn}>{state === "saving" ? "Saving…" : "Save plan"}</button>
      </div>
      {message && <p role={state === "error" ? "alert" : "status"} className={`text-xs ${state === "error" ? "text-red-500" : "text-emerald-600"}`}>{message}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {PLAN_SECTIONS.map((s) => (
          <label key={s.key} className="block space-y-1 text-sm">
            <span className="font-medium">{s.label}</span>
            <textarea aria-label={s.label} rows={s.key === "pitch" ? 2 : 4} maxLength={2000} placeholder={s.hint} value={data[s.key] ?? ""} onChange={(e) => setData((d) => ({ ...d, [s.key]: e.target.value }))} className={`${field} w-full`} />
          </label>
        ))}
      </div>
      <p className="text-[11px] opacity-70">Everyone on this project can read and edit the plan.</p>
    </div>
  );
}
