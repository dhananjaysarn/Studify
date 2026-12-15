import { api } from "./api";

export interface Person { id: number; name: string; personal_id: string }
export interface TeamProject {
  id: number; name: string; description: string; status: string; technologies: string[];
  owner: Person; role: "owner" | "member"; member_count: number; task_total: number; task_done: number; milestone_total: number; progress: number;
}
export interface Milestone {
  id: number; project: number; title: string; description: string; due_date: string | null;
  status: "Planned" | "In progress" | "Done"; position: number; task_total: number; task_done: number;
}
export type TaskStatus = "todo" | "doing" | "done";
export interface TeamTask {
  id: number; project: number; milestone: number | null; title: string; description: string; assignee: number | null;
  assignee_detail: Person | null; status: TaskStatus; due_date: string | null; created_by_name: string; created_at: string;
}
export interface Comment { id: number; project: number; text: string; author: Person; can_delete: boolean; created_at: string }
export interface Member { id: number; role: "owner" | "member"; user: Person }
export interface Invite { id: number; project: number; project_name: string; status: string; invited_by_detail: Person; invited_user_detail: Person; created_at: string }

type Page<T> = T[] | { results: T[] } | null;
const rows = <T,>(data: Page<T>): T[] => (Array.isArray(data) ? data : data?.results ?? []);
const q = (project: number) => `?project=${project}`;

export const teamApi = {
  projects: async () => rows(await api.get<Page<TeamProject>>("/teamwork/projects/")),
  project: (id: number) => api.get<TeamProject>(`/teamwork/projects/${id}/`),

  tasks: async (project: number) => rows(await api.get<Page<TeamTask>>(`/teamwork/tasks/${q(project)}`)),
  addTask: (body: { project: number; title: string; assignee?: number | null; milestone?: number | null; due_date?: string | null }) => api.post<TeamTask>("/teamwork/tasks/", body),
  updateTask: (id: number, body: Partial<Pick<TeamTask, "status" | "assignee" | "milestone" | "title" | "due_date">>) => api.patch<TeamTask>(`/teamwork/tasks/${id}/`, body),
  deleteTask: (id: number) => api.delete<null>(`/teamwork/tasks/${id}/`),

  milestones: async (project: number) => rows(await api.get<Page<Milestone>>(`/teamwork/milestones/${q(project)}`)),
  addMilestone: (body: { project: number; title: string; due_date?: string | null }) => api.post<Milestone>("/teamwork/milestones/", body),
  updateMilestone: (id: number, body: Partial<Pick<Milestone, "status" | "title" | "due_date">>) => api.patch<Milestone>(`/teamwork/milestones/${id}/`, body),
  deleteMilestone: (id: number) => api.delete<null>(`/teamwork/milestones/${id}/`),

  members: (project: number) => api.get<Member[]>(`/teamwork/members/${q(project)}`),
  removeMember: (id: number) => api.delete<null>(`/teamwork/members/${id}/`),

  invitesForProject: async (project: number) => rows(await api.get<Page<Invite>>(`/teamwork/invites/${q(project)}`)),
  myInvites: async () => rows(await api.get<Page<Invite>>("/teamwork/invites/")),
  invite: (project: number, identifier: string) => api.post<Invite>("/teamwork/invites/", { project, identifier }),
  cancelInvite: (id: number) => api.delete<null>(`/teamwork/invites/${id}/`),
  answerInvite: (id: number, accept: boolean) => api.post<{ status: string }>(`/teamwork/invites/${id}/${accept ? "accept" : "decline"}/`, {}),

  files: async (project: number) => rows(await api.get<Page<ProjectFile>>(`/teamwork/files/${q(project)}`)),
  uploadFile: (project: number, file: File) => { const f = new FormData(); f.append("project", String(project)); f.append("file", file); return api.upload<ProjectFile>("/teamwork/files/", f); },
  downloadFile: (file: ProjectFile) => api.download(`/teamwork/files/${file.id}/download/`, file.name),
  deleteFile: (id: number) => api.delete<null>(`/teamwork/files/${id}/`),

  hackathons: async (project: number) => rows(await api.get<Page<Hackathon>>(`/teamwork/hackathons/${q(project)}`)),
  addHackathon: (body: { project: number; name: string; organizer?: string; url?: string; starts_on?: string | null; deadline?: string | null }) => api.post<Hackathon>("/teamwork/hackathons/", body),
  updateHackathon: (id: number, body: Partial<Pick<Hackathon, "status" | "notes" | "deadline" | "name">>) => api.patch<Hackathon>(`/teamwork/hackathons/${id}/`, body),
  deleteHackathon: (id: number) => api.delete<null>(`/teamwork/hackathons/${id}/`),

  plan: (project: number) => api.get<Plan>(`/teamwork/plan/${q(project)}`),
  savePlan: (project: number, data: PlanData) => api.put<Plan>("/teamwork/plan/", { project, data }),

  comments: async (project: number) => rows(await api.get<Page<Comment>>(`/teamwork/comments/${q(project)}`)),
  addComment: (project: number, text: string) => api.post<Comment>("/teamwork/comments/", { project, text }),
  deleteComment: (id: number) => api.delete<null>(`/teamwork/comments/${id}/`),
};

export interface ProjectFile { id: number; project: number; name: string; content_type: string; size: number; uploaded_by_name: string; can_delete: boolean; created_at: string }
export type HackathonStatus = "Planning" | "Registered" | "Submitted" | "Completed" | "Skipped";
export const HACKATHON_STATUSES: HackathonStatus[] = ["Planning", "Registered", "Submitted", "Completed", "Skipped"];
export interface Hackathon { id: number; project: number; name: string; organizer: string; url: string; starts_on: string | null; deadline: string | null; status: HackathonStatus; notes: string }
export const MAX_FILE_MB = 2;

/** "3 days left", "due today", "2 days ago" for a yyyy-mm-dd deadline. */
export function daysLeftText(deadline: string | null, today = new Date()): string {
  if (!deadline) return "";
  const d = new Date(`${deadline}T00:00:00`);
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const n = Math.round((d.getTime() - t.getTime()) / 86_400_000);
  return n === 0 ? "due today" : n === 1 ? "1 day left" : n > 1 ? `${n} days left` : n === -1 ? "1 day ago" : `${-n} days ago`;
}
export const fileSizeText = (bytes: number) => (bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export const PLAN_SECTIONS = [
  { key: "problem", label: "Problem", hint: "Who struggles with what, and how do you know?" },
  { key: "audience", label: "Target users", hint: "Be specific: 'first-year engineering students in India', not 'everyone'." },
  { key: "solution", label: "Solution", hint: "What does your product do differently from what exists today?" },
  { key: "business_model", label: "Business model", hint: "Who pays, how much, and why (subscription, commission, ads, free + premium)?" },
  { key: "mvp", label: "MVP features", hint: "The smallest version that proves the idea. 3 to 5 features, one per line." },
  { key: "pitch", label: "One-line pitch", hint: "We help [who] do [what] by [how]." },
  { key: "next_30_days", label: "Next 30 days", hint: "Concrete steps: talk to 10 users, build the MVP, launch to one college." },
] as const;
export type PlanData = Partial<Record<(typeof PLAN_SECTIONS)[number]["key"], string>>;
export interface Plan { project: number; data: PlanData; updated_at: string | null }

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");
