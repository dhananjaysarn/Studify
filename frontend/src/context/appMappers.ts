/** Turns raw server data into the app's own types. Pure functions (no React), so each one can be tested on its own. */
import type { AppNotification, ApplicationStatus, Certification, Goal, Note, Opportunity, PaperAttempt, PracticalSubmission, ProductivityTask, Project, RoadmapItem, Skill, Student, StudyMaterial } from "../types";
import { type ApiRecord, apiList, idText, number, text } from "./appHelpers";

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

// ---------------------------------------------------------------- profile
/** The profile endpoint answers either `{...}` or `{ data: {...} }`. */
export const unwrapProfile = (raw: unknown): ApiRecord => {
  const r = raw as ApiRecord;
  return (r.data && typeof r.data === "object" ? r.data : r) as ApiRecord;
};

export const mapProfile = (raw: unknown, current: Student): Student => {
  const p = unwrapProfile(raw);
  return {
    ...current,
    id: text(p.id, current.id),
    personalId: text(p.personal_id, current.personalId),
    name: text(p.name, current.name),
    email: text(p.email, current.email),
    phone: text(p.phone, current.phone),
    location: text(p.location, current.location),
    college: text(p.college, current.college),
    course: text(p.course, current.course),
    level: text(p.level, current.level),
    semester: text(p.semester, current.semester),
    about: text(p.about, current.about),
    profileCompleteness: number(p.profile_completeness, current.profileCompleteness),
    targetRole: text(p.target_role, current.targetRole),
    linkedin: text(p.linkedin, current.linkedin),
    github: text(p.github, current.github),
    portfolio: text(p.portfolio, current.portfolio),
  };
};

export const mapNotifications = (payload: unknown): AppNotification[] =>
  apiList<ApiRecord>(payload).map((item) => ({
    id: idText(item.id),
    type: text(item.type, "learning") as AppNotification["type"],
    title: text(item.title),
    detail: text(item.detail),
    timestamp: text(item.timestamp),
    read: Boolean(item.read),
  }));

// ---------------------------------------------------------------- study
export const mapNotes = (payload: unknown): Note[] =>
  apiList<ApiRecord>(payload).map((item) => ({
    id: idText(item.id),
    title: text(item.title),
    content: text(item.content),
    subject: text(item.subject),
    tags: strings(item.tags),
    favorite: Boolean(item.favorite),
    updatedAt: text(item.updated_at, text(item.updatedAt)),
  }));

export const mapMaterials = (payload: unknown): StudyMaterial[] =>
  apiList<ApiRecord>(payload).map((item) => ({
    id: idText(item.id),
    title: text(item.title),
    type: text(item.type, "Notes") as StudyMaterial["type"],
    subject: text(item.subject),
    subjectId: idText(item.subject_id),
    description: text(item.description),
    source: text(item.source),
    date: text(item.created_at, text(item.date)),
    tags: strings(item.tags),
    favorite: Boolean(item.favorite),
    saved: Boolean(item.saved),
    url: text(item.url),
  }));

export const mapTasks = (payload: unknown): ProductivityTask[] =>
  apiList<ApiRecord>(payload).map((item) => ({
    id: idText(item.id),
    title: text(item.title),
    priority: text(item.priority, "medium") as ProductivityTask["priority"],
    completed: Boolean(item.completed),
    dueDate: text(item.due_date),
  }));

export const mapPaperAttempts = (payload: unknown): PaperAttempt[] =>
  apiList<ApiRecord>(payload)
    .map((item) => (item.payload && typeof item.payload === "object" ? (item.payload as PaperAttempt) : null))
    .filter((item): item is PaperAttempt => item !== null);

export const mapSavedPaperIds = (payload: unknown): string[] => apiList<ApiRecord>(payload).map((item) => idText(item.paper_id));

export const mapPracticalSubmissions = (payload: unknown): Record<string, PracticalSubmission> =>
  Object.fromEntries(
    apiList<ApiRecord>(payload).map((item) => {
      const submission: PracticalSubmission = {
        practicalId: idText(item.practical_id),
        code: text(item.code),
        output: text(item.output),
        status: text(item.status, "not_started") as PracticalSubmission["status"],
        lastTestedAt: text(item.last_tested_at) || undefined,
        notes: text(item.notes) || undefined,
      };
      return [submission.practicalId, submission];
    })
  );

// ---------------------------------------------------------------- career
export const mapGoals = (payload: unknown): Goal[] =>
  apiList<ApiRecord>(payload).map((item) => ({
    id: idText(item.id),
    title: text(item.title),
    category: text(item.category, "personal") as Goal["category"],
    timeframe: text(item.timeframe),
    deadline: text(item.deadline),
    progress: number(item.progress),
    status: text(item.status, "not_started") as Goal["status"],
    priority: text(item.priority, "medium") as Goal["priority"],
  }));

export const mapRoadmap = (payload: unknown): RoadmapItem[] =>
  apiList<ApiRecord>(payload).map((item) => ({
    id: idText(item.id),
    title: text(item.title),
    status: text(item.status, "Planned") as RoadmapItem["status"],
    stage: number(item.stage, 1),
    dependencies: strings(item.dependencies),
    resources: strings(item.resources),
  }));

/** Opportunities joined with the student's own application for each one. */
export const mapOpportunities = (opportunities: unknown, applications: unknown): Opportunity[] => {
  const byOpportunity = new Map(apiList<ApiRecord>(applications).map((item) => [idText(item.opportunity), item]));
  return apiList<ApiRecord>(opportunities).map((item) => {
    const application = byOpportunity.get(idText(item.id));
    return {
      ...item,
      id: idText(item.id),
      applicationId: idText(application?.id),
      title: text(item.title),
      organization: text(item.organization),
      type: text(item.type, "Course") as Opportunity["type"],
      location: text(item.location),
      mode: text(item.mode, "Remote") as Opportunity["mode"],
      deadline: text(item.deadline),
      eligibility: text(item.eligibility),
      requirements: strings(item.requirements),
      skills: strings(item.skills),
      description: text(item.description),
      applicationStatus: text(application?.status, "New") as ApplicationStatus,
    } as Opportunity;
  });
};

export const mapSkills = (payload: unknown): Skill[] =>
  apiList<ApiRecord>(payload).map((item) => ({
    id: idText(item.id),
    name: text(item.name),
    category: text(item.category),
    level: text(item.level),
    progress: number(item.progress),
    target: number(item.target, 100),
    evidence: text(item.evidence),
  }));

export const mapProjects = (payload: unknown): Project[] =>
  apiList<ApiRecord>(payload).map((item) => ({
    id: idText(item.id),
    name: text(item.name),
    description: text(item.description),
    technologies: strings(item.technologies),
    role: text(item.role),
    progress: number(item.progress),
    status: text(item.status),
    milestones: strings(item.milestones),
    links: Array.isArray(item.links) ? (item.links as Project["links"]) : [],
  }));

export const mapCertifications = (payload: unknown): Certification[] =>
  apiList<ApiRecord>(payload).map((item) => ({
    id: idText(item.id),
    name: text(item.name),
    issuer: text(item.issuer),
    status: text(item.status, "Planned") as Certification["status"],
    progress: number(item.progress),
    date: text(item.date),
    credential: text(item.credential),
    skills: strings(item.skills),
    officialUrl: text(item.official_url),
    lastVerified: text(item.last_verified),
  }));
