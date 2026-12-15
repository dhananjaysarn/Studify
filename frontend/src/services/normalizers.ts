import type {
  Assignment,
  Certification,
  Goal,
  Note,
  ProductivityTask,
  Project,
  Skill,
  StudyMaterial,
} from "../types";

type ApiRecord = Record<string, unknown>;

const stringValue = (value: unknown, fallback = "") => (typeof value === "string" ? value : fallback);
const numberValue = (value: unknown, fallback = 0) => (typeof value === "number" ? value : fallback);
const stringArray = (value: unknown) => (Array.isArray(value) ? value.map(String) : []);

export function normalizeAssignment(value: ApiRecord): Assignment {
  return {
    id: String(value.id),
    title: stringValue(value.title),
    subject: stringValue(value.subject),
    subjectId: stringValue(value.subject_id),
    deadline: stringValue(value.deadline),
    status: stringValue(value.status, "not_started") as Assignment["status"],
    priority: stringValue(value.priority, "medium") as Assignment["priority"],
    progress: numberValue(value.progress),
    description: stringValue(value.description),
  };
}

export function toAssignmentPayload(value: Partial<Assignment>) {
  return {
    ...(value.title !== undefined ? { title: value.title } : {}),
    ...(value.subject !== undefined ? { subject: value.subject } : {}),
    ...(value.subjectId !== undefined ? { subject_id: value.subjectId } : {}),
    ...(value.deadline !== undefined ? { deadline: value.deadline || null } : {}),
    ...(value.status !== undefined ? { status: value.status } : {}),
    ...(value.priority !== undefined ? { priority: value.priority } : {}),
    ...(value.progress !== undefined ? { progress: value.progress } : {}),
    ...(value.description !== undefined ? { description: value.description ?? "" } : {}),
  };
}

export function normalizeNote(value: ApiRecord): Note {
  return {
    id: String(value.id),
    title: stringValue(value.title),
    content: stringValue(value.content),
    subject: stringValue(value.subject),
    tags: stringArray(value.tags),
    favorite: Boolean(value.favorite),
    updatedAt: stringValue(value.updated_at, stringValue(value.updatedAt)),
  };
}

export function toNotePayload(value: Partial<Note>) {
  return {
    ...(value.title !== undefined ? { title: value.title } : {}),
    ...(value.content !== undefined ? { content: value.content } : {}),
    ...(value.subject !== undefined ? { subject: value.subject } : {}),
    ...(value.tags !== undefined ? { tags: value.tags } : {}),
    ...(value.favorite !== undefined ? { favorite: value.favorite } : {}),
  };
}

export function normalizeMaterial(value: ApiRecord): StudyMaterial {
  return {
    id: String(value.id),
    title: stringValue(value.title),
    type: stringValue(value.type, "Notes") as StudyMaterial["type"],
    subject: stringValue(value.subject),
    subjectId: stringValue(value.subject_id),
    description: stringValue(value.description),
    source: stringValue(value.source),
    date: stringValue(value.created_at, stringValue(value.date)),
    tags: stringArray(value.tags),
    favorite: Boolean(value.favorite),
    saved: Boolean(value.saved),
    url: stringValue(value.url),
  };
}

export function normalizeGoal(value: ApiRecord): Goal {
  return {
    id: String(value.id),
    title: stringValue(value.title),
    category: stringValue(value.category, "personal") as Goal["category"],
    timeframe: stringValue(value.timeframe),
    deadline: stringValue(value.deadline),
    progress: numberValue(value.progress),
    status: stringValue(value.status, "not_started") as Goal["status"],
    priority: stringValue(value.priority, "medium") as Goal["priority"],
  };
}

export function normalizeTask(value: ApiRecord): ProductivityTask {
  return {
    id: String(value.id),
    title: stringValue(value.title),
    priority: stringValue(value.priority, "medium") as ProductivityTask["priority"],
    completed: Boolean(value.completed),
    dueDate: stringValue(value.due_date, stringValue(value.dueDate)),
  };
}

export function normalizeSkill(value: ApiRecord): Skill {
  return {
    id: String(value.id),
    name: stringValue(value.name),
    category: stringValue(value.category),
    level: stringValue(value.level),
    progress: numberValue(value.progress),
    target: numberValue(value.target, 100),
    evidence: stringValue(value.evidence),
  };
}

export function normalizeProject(value: ApiRecord): Project {
  return {
    id: String(value.id),
    name: stringValue(value.name),
    description: stringValue(value.description),
    technologies: stringArray(value.technologies),
    role: stringValue(value.role),
    progress: numberValue(value.progress),
    status: stringValue(value.status),
    milestones: stringArray(value.milestones),
    links: Array.isArray(value.links) ? value.links as Project["links"] : [],
  };
}

export function normalizeCertification(value: ApiRecord): Certification {
  return {
    id: String(value.id),
    name: stringValue(value.name),
    issuer: stringValue(value.issuer),
    status: stringValue(value.status, "Planned") as Certification["status"],
    progress: numberValue(value.progress),
    date: stringValue(value.date),
    credential: stringValue(value.credential),
    skills: stringArray(value.skills),
    officialUrl: stringValue(value.official_url, stringValue(value.officialUrl)),
  };
}
