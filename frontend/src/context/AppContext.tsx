import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { practicalLabs, previousYearPapers } from "../data/learnData";
import type {
  AIMessage,
  AIStructuredResponse,
  AppNotification,
  Assignment,
  CareerProfile,
  Certification,
  Document,
  Goal,
  Note,
  Opportunity,
  ProductivityTask,
  Project,
  RoadmapItem,
  ResumeData,
  Skill,
  Student,
  StudyMaterial,
  ApplicationStatus,
  UserSettings,
  User,
  PaperAttempt,
  QuestionPaper,
  PracticalLab,
  PracticalSubmission,
  QuestionEvaluation,
} from "../types";
import { supabaseSignOut } from "../services/supabase";
import { ApiError, api, authApi } from "../services/api";
import {
  normalizeAssignment,
  normalizeCertification,
  normalizeGoal,
  normalizeMaterial,
  normalizeNote,
  normalizeProject,
  normalizeSkill,
  normalizeTask,
  toAssignmentPayload,
  toNotePayload,
} from "../services/normalizers";

type Theme = "light" | "dark";

type ApiRecord = Record<string, unknown>;

function apiList<T extends ApiRecord>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object" && Array.isArray((payload as { results?: unknown }).results)) {
    return (payload as { results: T[] }).results;
  }
  return [];
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/** API ids are numbers; keep them as strings (text() would turn them into ""). */
function idText(value: unknown): string {
  return typeof value === "string" ? value : typeof value === "number" ? String(value) : "";
}

function number(value: unknown, fallback = 0): number {
  return typeof value === "number" ? value : fallback;
}

function normalizeDocument(item: ApiRecord): Document {
  const status = text(item.status, "UPLOADED").toLowerCase();
  return {
    id: idText(item.id),
    name: text(item.filename, "Untitled document"),
    subject: text(item.subject),
    uploadedAt: text(item.uploaded_at, "Just now"),
    status: status === "completed" ? "completed" : status === "failed" ? "failed" : status === "processing" ? "analyzing" : "uploading",
    summary: text(item.summary) || undefined,
    keyPoints: Array.isArray(item.metadata) ? item.metadata.map(String) : undefined,
  };
}

type AppContextValue = {
  student: Student;
  currentUser: User | null;
  career: CareerProfile;
  theme: Theme;
  settings: UserSettings;
  isSettingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  updateSettings: (updates: Partial<UserSettings>) => void;
  assignments: Assignment[];
  notifications: AppNotification[];
  opportunities: Opportunity[];
  skills: Skill[];
  notes: Note[];
  studyMaterials: StudyMaterial[];
  documents: Document[];
  analytics: {
    assignments: { total: number; completed: number; overdue: number };
    productivity: { tasks_total: number; tasks_completed: number; completion_rate: number | null };
    goals: { total: number; completed: number; completion_rate: number | null };
    academic: { subjects: number; attendance_sessions: number; attendance_rate: number | null; results_count: number; average_marks: number | null; progress: number | null };
    learning: { notes: number; materials: number; saved_materials: number };
    career: { skills: number; skill_readiness: number | null; projects: number; certifications: number; profile_ready: boolean };
    upcoming_deadlines: number;
    data_state: string;
  } | null;
  goals: Goal[];
  tasks: ProductivityTask[];
  projects: Project[];
  certifications: Certification[];
  roadmap: RoadmapItem[];
  aiMessages: AIMessage[];
  resume: ResumeData;
  isAuthenticated: boolean;
  toast: string | null;
  // Auth
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  finishExternalLogin: () => Promise<boolean>;
  // Assignments
  completeAssignment: (id: string) => Promise<void>;
  addAssignment: (assignment: Omit<Assignment, "id">) => Promise<boolean>;
  deleteAssignment: (id: string) => Promise<boolean>;
  updateAssignment: (id: string, updates: Partial<Assignment>) => Promise<void>;
  // Notifications
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearNotifications: () => Promise<void>;
  // Opportunities
  toggleOpportunitySaved: (id: string) => Promise<void>;
  updateApplicationStatus: (id: string, status: ApplicationStatus) => Promise<void>;
  // Skills, Goals & Certifications
  updateSkill: (id: string, progress: number) => Promise<void>;
  addSkill: (skill: Omit<Skill, "id">) => Promise<boolean>;
  deleteSkill: (id: string) => Promise<boolean>;
  addProject: (project: Omit<Project, "id">) => Promise<boolean>;
  deleteProject: (id: string) => Promise<void>;
  addGoal: (goal: Omit<Goal, "id">) => Promise<boolean>;
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>;
  completeGoal: (id: string) => Promise<void>;
  deleteGoal: (id: string) => Promise<boolean>;
  toggleRoadmapItem: (id: string) => Promise<void>;
  updateCertifications: (certs: Certification[]) => Promise<boolean>;
  deleteCertification: (id: string) => Promise<boolean>;
  // Notes & Materials
  saveNote: (note: Note) => Promise<boolean>;
  deleteNote: (id: string) => Promise<void>;
  toggleNoteFavorite: (id: string) => Promise<void>;
  toggleMaterialFavorite: (id: string) => Promise<void>;
  toggleMaterialSaved: (id: string) => Promise<void>;
  // Tasks
  toggleTask: (id: string) => Promise<void>;
  addTask: (title: string, priority?: ProductivityTask["priority"]) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  // Documents
  uploadDocument: (file: File, subject: string) => Promise<void>;
  // Profile
  updateStudent: (updates: Partial<Student>) => Promise<boolean>;
  updateCareer: (updates: Partial<CareerProfile>) => Promise<boolean>;
  updateResume: (updates: Partial<ResumeData>) => Promise<boolean>;
  // AI
  /** Resolves true when the AI answered, false when it failed (the question is removed from the thread so the caller can put it back). */
  sendAiMessage: (message: string, context?: string) => Promise<boolean>;
  /** After a failed login: the server's message when sign-in is paused (too many tries), otherwise an empty string. */
  getAuthError: () => string;
  clearAiConversation: () => void;
  // Theme & Toast
  showToast: (message: string) => void;
  clearToast: () => void;
  // Learn & Academic Intelligence
  paperAttempts: PaperAttempt[];
  recordPaperAttempt: (attempt: PaperAttempt) => Promise<void>;
  savedPaperIds: string[];
  togglePaperSaved: (id: string) => Promise<void>;
  assignmentDrafts: Record<string, { answer: string; feedback?: any; status: string }>;
  saveAssignmentDraft: (assignmentId: string, answer: string, status?: string, feedback?: any) => Promise<void>;
  practicalSubmissions: Record<string, PracticalSubmission>;
  savePracticalSubmission: (submission: PracticalSubmission) => Promise<void>;
  examReadinessPercentage: number | null;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const emptyStudent: Student = {
    id: "", name: "", email: "", phone: "", location: "", college: "", course: "",
    level: "", semester: "", about: "", profileCompleteness: 0, targetRole: "",
  };
  const emptyCareer: CareerProfile = { role: "", industry: "", readiness: 0, targetDate: "", careerGoal: "", matchScore: 0 };
  const [student, setStudent] = useState<Student>(emptyStudent);
  const [career, setCareer] = useState<CareerProfile>(emptyCareer);
  const [theme] = useState<Theme>("dark");
  const [settings, setSettings] = useState<UserSettings>({
    theme: "dark",
    notifications: true,
    emailDigest: false,
    reducedMotion: false,
    privacyMode: false,
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = "light";
    localStorage.setItem("studify_theme", theme);
    setSettings((current) => ({ ...current, theme }));
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-reduced-motion", settings.reducedMotion ? "true" : "false");
  }, [settings.reducedMotion]);

  const openSettings = useCallback(() => setIsSettingsOpen(true), []);
  const closeSettings = useCallback(() => setIsSettingsOpen(false), []);
  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings((s) => ({ ...s, ...updates, theme: "dark" }));
  }, []);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterial[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [analytics, setAnalytics] = useState<AppContextValue["analytics"]>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<ProductivityTask[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapItem[]>([]);
  const [aiMessages, setAiMessages] = useState<AIMessage[]>([]);
  const [aiConversationId, setAiConversationId] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem("studify_auth") === "true");
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const isAuth = localStorage.getItem("studify_auth") === "true";
    if (!isAuth) return null;
    const storedUser = localStorage.getItem("studify_user");
    if (storedUser) {
      try {
        return JSON.parse(storedUser);
      } catch {
        // fallback
      }
    }
    return null;
  });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Learn & Academic Intelligence States
  const [paperAttempts, setPaperAttempts] = useState<PaperAttempt[]>([]);

  const [savedPaperIds, setSavedPaperIds] = useState<string[]>([]);

  const [assignmentDrafts, setAssignmentDrafts] = useState<Record<string, { answer: string; feedback?: any; status: string }>>({});

  const [practicalSubmissions, setPracticalSubmissions] = useState<Record<string, PracticalSubmission>>({});

  const recordPaperAttempt = useCallback(async (attempt: PaperAttempt) => {
    try {
      const response = await api.post<ApiRecord>("/paper-attempts/", { paper_id: attempt.paperId, payload: attempt });
      const persisted = response?.payload as PaperAttempt | undefined;
      setPaperAttempts((prev) => [persisted ?? attempt, ...prev.filter((item) => item.id !== attempt.id)]);
    } catch {
      showToast("Could not save paper attempt");
    }
  }, [showToast]);

  const togglePaperSaved = useCallback(async (id: string) => {
    try {
      const response = await api.post<ApiRecord>("/saved-papers/toggle/", { paper_id: id });
      const saved = Boolean(response?.saved);
      setSavedPaperIds((prev) => saved ? [...new Set([...prev, id])] : prev.filter((pId) => pId !== id));
    } catch {
      showToast("Could not update saved paper");
    }
  }, [showToast]);

  const saveAssignmentDraft = useCallback(async (assignmentId: string, answer: string, status = "in_progress", feedback?: any) => {
    setAssignmentDrafts((prev) => {
      const updated = {
        ...prev,
        [assignmentId]: { answer, status, feedback: feedback || prev[assignmentId]?.feedback },
      };
      return updated;
    });
    try {
      await api.patch(`/assignments/${assignmentId}/submission/`, {
        answer,
        status: status === "submitted" ? "submitted" : "draft",
      });
    } catch {
      showToast("Could not save assignment draft");
    }
  }, [showToast]);

  const savePracticalSubmission = useCallback(async (submission: PracticalSubmission) => {
    setPracticalSubmissions((prev) => ({ ...prev, [submission.practicalId]: submission }));
    try {
      await api.post("/practical-submissions/", {
        practical_id: submission.practicalId,
        code: submission.code,
        output: submission.output,
        status: submission.status,
        last_tested_at: submission.lastTestedAt ?? null,
        notes: submission.notes ?? "",
      });
    } catch {
      showToast("Could not save practical submission");
    }
  }, [showToast]);

  // Calculate dynamic Exam Readiness percentage
  const examReadinessPercentage = useMemo(() => {
    if (!paperAttempts.length && !assignments.length) return null;
    const scores: number[] = [];
    if (paperAttempts.length) {
      scores.push(paperAttempts.reduce((total, attempt) => total + attempt.percentage, 0) / paperAttempts.length);
    }
    if (assignments.length) {
      scores.push(assignments.filter((assignment) => assignment.status === "completed").length / assignments.length * 100);
    }
    return Math.round(scores.reduce((total, score) => total + score, 0) / scores.length);
  }, [paperAttempts, assignments]);

  const [resume, setResume] = useState<ResumeData>({
    summary: "",
    education: [],
    achievements: [],
    links: [],
  });

  useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;
    const hydrate = async () => {
      const load = async <T,>(path: string, domain: string): Promise<T | null> => {
        try {
          return await api.get<T>(path);
        } catch {
          if (!cancelled) showToast(`Unable to load ${domain}.`);
          return null;
        }
      };
      const [
        profileResponse,
        assignmentsResponse,
        notificationsResponse,
        notesResponse,
        materialsResponse,
        documentsResponse,
        goalsResponse,
        tasksResponse,
        roadmapResponse,
        opportunitiesResponse,
        applicationsResponse,
        skillsResponse,
        projectsResponse,
        certificationsResponse,
        careerResponse,
        resumeResponse,
        analyticsResponse,
        paperAttemptsResponse,
        savedPapersResponse,
        practicalSubmissionsResponse,
      ] = await Promise.all([
        load<ApiRecord>("/profile/", "profile"),
        load<unknown>("/assignments/", "assignments"),
        load<unknown>("/notifications/", "notifications"),
        load<unknown>("/notes/", "notes"),
        load<unknown>("/materials/", "materials"),
        load<unknown>("/documents/", "documents"),
        load<unknown>("/goals/", "goals"),
        load<unknown>("/tasks/", "tasks"),
        load<unknown>("/roadmap/", "roadmap"),
        load<unknown>("/opportunities/", "opportunities"),
        load<unknown>("/applications/", "applications"),
        load<unknown>("/skills/", "skills"),
        load<unknown>("/projects/", "projects"),
        load<unknown>("/certifications/", "certifications"),
        load<ApiRecord>("/career/profile/me/", "career profile"),
        load<ResumeData>("/career/resume/me/", "resume"),
        load<AppContextValue["analytics"]>("/analytics/dashboard/", "analytics"),
        load<unknown>("/paper-attempts/", "paper attempts"),
        load<unknown>("/saved-papers/", "saved papers"),
        load<unknown>("/practical-submissions/", "practical submissions"),
      ]);

      if (cancelled) return;

      if (profileResponse) {
        const rawProfile = profileResponse as ApiRecord;
        const profile = (rawProfile.data && typeof rawProfile.data === "object" ? rawProfile.data : rawProfile) as ApiRecord;
        setStudent((current) => ({
          ...current,
          id: text(profile.id, current.id),
          personalId: text(profile.personal_id, current.personalId),
          name: text(profile.name, current.name),
          email: text(profile.email, current.email),
          phone: text(profile.phone, current.phone),
          location: text(profile.location, current.location),
          college: text(profile.college, current.college),
          course: text(profile.course, current.course),
          level: text(profile.level, current.level),
          semester: text(profile.semester, current.semester),
          about: text(profile.about, current.about),
          profileCompleteness: number(profile.profile_completeness, current.profileCompleteness),
          targetRole: text(profile.target_role, current.targetRole),
          linkedin: text(profile.linkedin, current.linkedin),
          github: text(profile.github, current.github),
          portfolio: text(profile.portfolio, current.portfolio),
        }));
      }

      setAssignments(apiList<ApiRecord>(assignmentsResponse).map(normalizeAssignment));
      setDocuments(apiList<ApiRecord>(documentsResponse).map(normalizeDocument));
      setNotifications(apiList<ApiRecord>(notificationsResponse).map((item) => ({
        id: idText(item.id),
        type: text(item.type, "learning") as AppNotification["type"],
        title: text(item.title),
        detail: text(item.detail),
        timestamp: text(item.timestamp),
        read: Boolean(item.read),
      })));
      setNotes(apiList<ApiRecord>(notesResponse).map((item) => ({
        id: idText(item.id),
        title: text(item.title),
        content: text(item.content),
        subject: text(item.subject),
        tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
        favorite: Boolean(item.favorite),
        updatedAt: text(item.updated_at, text(item.updatedAt)),
      })));
      setStudyMaterials(apiList<ApiRecord>(materialsResponse).map((item) => ({
        id: idText(item.id),
        title: text(item.title),
        type: text(item.type, "Notes") as StudyMaterial["type"],
        subject: text(item.subject),
        subjectId: idText(item.subject_id),
        description: text(item.description),
        source: text(item.source),
        date: text(item.created_at, text(item.date)),
        tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
        favorite: Boolean(item.favorite),
        saved: Boolean(item.saved),
        url: text(item.url),
      })));
      setGoals(apiList<ApiRecord>(goalsResponse).map((item) => ({
        id: idText(item.id),
        title: text(item.title),
        category: text(item.category, "personal") as Goal["category"],
        timeframe: text(item.timeframe),
        deadline: text(item.deadline),
        progress: number(item.progress),
        status: text(item.status, "not_started") as Goal["status"],
        priority: text(item.priority, "medium") as Goal["priority"],
      })));
      setTasks(apiList<ApiRecord>(tasksResponse).map((item) => ({
        id: idText(item.id),
        title: text(item.title),
        priority: text(item.priority, "medium") as ProductivityTask["priority"],
        completed: Boolean(item.completed),
        dueDate: text(item.due_date),
      })));
      setPaperAttempts(apiList<ApiRecord>(paperAttemptsResponse).map((item) => {
        const payload = item.payload;
        return payload && typeof payload === "object"
          ? payload as PaperAttempt
          : null;
      }).filter((item): item is PaperAttempt => item !== null));
      setSavedPaperIds(apiList<ApiRecord>(savedPapersResponse).map((item) => idText(item.paper_id)));
      setPracticalSubmissions(Object.fromEntries(
        apiList<ApiRecord>(practicalSubmissionsResponse).map((item) => {
          const submission: PracticalSubmission = {
            practicalId: idText(item.practical_id),
            code: text(item.code),
            output: text(item.output),
            status: text(item.status, "not_started") as PracticalSubmission["status"],
            lastTestedAt: text(item.last_tested_at) || undefined,
            notes: text(item.notes) || undefined,
          };
          return [submission.practicalId, submission];
        }),
      ));
      setRoadmap(apiList<ApiRecord>(roadmapResponse).map((item) => ({
        id: idText(item.id),
        title: text(item.title),
        status: text(item.status, "Planned") as RoadmapItem["status"],
        stage: number(item.stage, 1),
        dependencies: Array.isArray(item.dependencies) ? item.dependencies.map(String) : [],
        resources: Array.isArray(item.resources) ? item.resources.map(String) : [],
      })));
      const applications = apiList<ApiRecord>(applicationsResponse);
      const applicationByOpportunity = new Map(applications.map((item) => [idText(item.opportunity), item]));
      setOpportunities(apiList<ApiRecord>(opportunitiesResponse).map((item) => {
        const application = applicationByOpportunity.get(idText(item.id));
        return ({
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
        requirements: Array.isArray(item.requirements) ? item.requirements.map(String) : [],
        skills: Array.isArray(item.skills) ? item.skills.map(String) : [],
        description: text(item.description),
        applicationStatus: text(application?.status, "New") as ApplicationStatus,
      } as Opportunity);
      }));
      setSkills(apiList<ApiRecord>(skillsResponse).map((item) => ({
        id: idText(item.id),
        name: text(item.name),
        category: text(item.category),
        level: text(item.level),
        progress: number(item.progress),
        target: number(item.target, 100),
        evidence: text(item.evidence),
      })));
      setProjects(apiList<ApiRecord>(projectsResponse).map((item) => ({
        id: idText(item.id),
        name: text(item.name),
        description: text(item.description),
        technologies: Array.isArray(item.technologies) ? item.technologies.map(String) : [],
        role: text(item.role),
        progress: number(item.progress),
        status: text(item.status),
        milestones: Array.isArray(item.milestones) ? item.milestones.map(String) : [],
        links: Array.isArray(item.links) ? item.links as Project["links"] : [],
      })));
      setCertifications(apiList<ApiRecord>(certificationsResponse).map((item) => ({
        id: idText(item.id),
        name: text(item.name),
        issuer: text(item.issuer),
        status: text(item.status, "Planned") as Certification["status"],
        progress: number(item.progress),
        date: text(item.date),
        credential: text(item.credential),
        skills: Array.isArray(item.skills) ? item.skills.map(String) : [],
        officialUrl: text(item.official_url),
        lastVerified: text(item.last_verified),
      })));
      if (careerResponse) setCareer((current) => ({ ...current, ...careerResponse }));
      if (resumeResponse) setResume(resumeResponse);
      setAnalytics(analyticsResponse);
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, showToast]);

  const authErrorRef = useRef("");
  const getAuthError = useCallback(() => authErrorRef.current, []);
  const login = useCallback(async (email: string, password: string) => {
    authErrorRef.current = "";
    if (!email || !password) return false;


    try {
      const response = await authApi.login(email, password);
      if (!response) return false;
      localStorage.setItem("studify_token", response.access);
      localStorage.setItem("studify_refresh_token", response.refresh);
      localStorage.setItem("studify_auth", "true");
      localStorage.setItem("studify_user", JSON.stringify(response.user));
      setCurrentUser(response.user);
      setIsAuthenticated(true);
      return true;
    } catch (e) {
      // 429 = too many wrong passwords: the server's message says how long to wait
      authErrorRef.current = e instanceof ApiError && e.status === 429 ? e.message : "";
      return false;
    }
  }, [student.id, student.name]);

  const register = useCallback(async (name: string, email: string, password: string) => {
    if (!name.trim() || !email.trim() || !password) return false;


    try {
      const response = await authApi.register({ name, email, password });
      if (!response) return false;
      localStorage.setItem("studify_token", response.access);
      localStorage.setItem("studify_refresh_token", response.refresh);
      localStorage.setItem("studify_auth", "true");
      localStorage.setItem("studify_user", JSON.stringify(response.user));
      setStudent((s) => ({ ...s, id: response.user.id, name: response.user.name, email: response.user.email }));
      setCurrentUser(response.user);
      setIsAuthenticated(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  /** Called after a Supabase sign-in succeeds: the backend verifies the token and returns the user + role. */
  const finishExternalLogin = useCallback(async () => {
    try {
      const user = await authApi.me();
      if (!user) return false;
      localStorage.setItem("studify_auth", "true");
      localStorage.setItem("studify_user", JSON.stringify(user));
      setStudent((s) => ({ ...s, id: user.id, name: user.name, email: user.email }));
      setCurrentUser(user);
      setIsAuthenticated(true);
      return true;
    } catch {
      void supabaseSignOut();
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    void supabaseSignOut();
    localStorage.removeItem("studify_auth");
    localStorage.removeItem("studify_token");
    localStorage.removeItem("studify_refresh_token");
    localStorage.removeItem("studify_user");
    setCurrentUser(null);
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      setCurrentUser(null);
      setIsAuthenticated(false);
      showToast("Your session expired. Please sign in again.");
    };
    window.addEventListener("studify:session-expired", handleSessionExpired);
    return () => window.removeEventListener("studify:session-expired", handleSessionExpired);
  }, [showToast]);

  const completeAssignment = useCallback(async (id: string) => {
    try {
      const response = await api.patch<ApiRecord>(`/assignments/${id}/complete/`, {});
      if (response) setAssignments((items) => items.map((item) => item.id === id ? normalizeAssignment(response) : item));
      showToast("Assignment marked complete");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not complete assignment");
    }
  }, [showToast]);

  const addAssignment = useCallback(async (assignment: Omit<Assignment, "id">) => {
    try {
      const response = await api.post<ApiRecord>("/assignments/", toAssignmentPayload(assignment));
      if (response) setAssignments((items) => [normalizeAssignment(response), ...items]);
      showToast("Assignment added");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save assignment");
      return false;
    }
  }, [showToast]);

  const deleteAssignment = useCallback(async (id: string) => {
    try {
      await api.delete(`/assignments/${id}/`);
      setAssignments((items) => items.filter((item) => item.id !== id));
      showToast("Assignment deleted");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not delete assignment");
      return false;
    }
  }, [showToast]);

  const updateAssignment = useCallback(async (id: string, updates: Partial<Assignment>) => {
    try {
      const response = await api.patch<ApiRecord>(`/assignments/${id}/`, toAssignmentPayload(updates));
      if (response) setAssignments((items) => items.map((item) => item.id === id ? normalizeAssignment(response) : item));
    } catch {
      showToast("Could not update assignment");
    }
  }, [showToast]);

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      const response = await api.patch<AppNotification>(`/notifications/${id}/mark_read/`, {});
      if (response) setNotifications((items) => items.map((item) => item.id === id ? response : item));
    } catch {
      showToast("Could not update notification");
    }
  }, [showToast]);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await api.post("/notifications/mark_all_read/", {});
      const response = await api.get<unknown>("/notifications/");
      if (response) setNotifications(apiList<ApiRecord>(response).map((item) => ({
        id: idText(item.id), type: text(item.type, "learning") as AppNotification["type"],
        title: text(item.title), detail: text(item.detail), timestamp: text(item.timestamp), read: Boolean(item.read),
      })));
    } catch {
      showToast("Could not update notifications");
    }
  }, [showToast]);

  const clearNotifications = useCallback(async () => {
    try {
      await Promise.all(notifications.map((item) => api.delete(`/notifications/${item.id}/`)));
      setNotifications([]);
    } catch {
      showToast("Could not clear notifications");
    }
  }, [notifications, showToast]);

  const toggleOpportunitySaved = useCallback(async (id: string) => {
    const opportunity = opportunities.find((item) => item.id === id);
    if (!opportunity) return;
    try {
      if (opportunity.applicationStatus === "Saved") {
        await api.delete(`/opportunities/${id}/save/`);
        setOpportunities((items) => items.map((item) => item.id === id ? { ...item, applicationStatus: "New" } : item));
      } else {
        const response = await api.post<ApiRecord>(`/opportunities/${id}/save/`, {});
        setOpportunities((items) => items.map((item) => item.id === id ? { ...item, applicationStatus: text(response?.status, "Saved") as ApplicationStatus } : item));
      }
      showToast("Opportunity saved status updated");
    } catch {
      showToast("Could not update saved opportunity");
    }
  }, [opportunities, showToast]);

  const updateApplicationStatus = useCallback(async (id: string, status: ApplicationStatus) => {
    try {
      const applicationId = opportunities.find((item) => item.id === id)?.applicationId;
      const response = applicationId
        ? await api.patch<ApiRecord>(`/applications/${applicationId}/`, { status })
        : await api.post<ApiRecord>("/applications/", { opportunity: id, status });
      if (response) setOpportunities((items) => items.map((item) => item.id === id ? { ...item, applicationStatus: text(response.status, status) as ApplicationStatus } : item));
      showToast(`Status updated to ${status}`);
    } catch {
      showToast("Could not update application");
    }
  }, [opportunities, showToast]);

  const updateSkill = useCallback(async (id: string, progress: number) => {
    try {
      const response = await api.patch<ApiRecord>(`/skills/${id}/`, { progress: Math.min(100, progress) });
      if (response) setSkills((items) => items.map((item) => item.id === id ? normalizeSkill(response) : item));
    } catch {
      showToast("Could not update skill");
    }
  }, [showToast]);

  const addSkill = useCallback(async (skill: Omit<Skill, "id">) => {
    try {
      const response = await api.post<ApiRecord>("/skills/", skill);
      if (!response) throw new Error("The server did not confirm the skill was saved.");
      setSkills((items) => [...items, normalizeSkill(response)]);
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not add skill");
      return false;
    }
  }, [showToast]);

  const deleteSkill = useCallback(async (id: string) => {
    try {
      await api.delete(`/skills/${id}/`);
      setSkills((items) => items.filter((item) => item.id !== id));
      showToast("Skill deleted");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not delete skill");
      return false;
    }
  }, [showToast]);

  const addProject = useCallback(async (project: Omit<Project, "id">) => {
    try {
      const response = await api.post<ApiRecord>("/projects/", project);
      if (!response) throw new Error("The server did not confirm the project was saved.");
      setProjects((items) => [normalizeProject(response), ...items]);
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not add project");
      return false;
    }
  }, [showToast]);

  const deleteProject = useCallback(async (id: string) => {
    try {
      await api.delete(`/projects/${id}/`);
      setProjects((items) => items.filter((item) => item.id !== id));
    } catch {
      showToast("Could not delete project");
    }
  }, [showToast]);

  const addGoal = useCallback(async (goal: Omit<Goal, "id">) => {
    try {
      const response = await api.post<ApiRecord>("/goals/", goal);
      if (!response) throw new Error("The server did not confirm the goal was saved.");
      setGoals((items) => [normalizeGoal(response), ...items]);
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save goal");
      return false;
    }
  }, [showToast]);

  const deleteGoal = useCallback(async (id: string) => {
    try {
      await api.delete(`/goals/${id}/`);
      setGoals((items) => items.filter((item) => item.id !== id));
      showToast("Goal deleted");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not delete goal");
      return false;
    }
  }, [showToast]);

  const updateGoal = useCallback(async (id: string, updates: Partial<Goal>) => {
    try {
      const response = await api.patch<ApiRecord>(`/goals/${id}/`, updates);
      if (response) setGoals((items) => items.map((item) => item.id === id ? normalizeGoal(response) : item));
    } catch {
      showToast("Could not update goal");
    }
  }, [showToast]);

  const completeGoal = useCallback(async (id: string) => {
    try {
      const response = await api.patch<ApiRecord>(`/goals/${id}/complete/`, {});
      if (response) setGoals((items) => items.map((item) => item.id === id ? normalizeGoal(response) : item));
      showToast("Goal completed!");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not complete goal");
    }
  }, [showToast]);

  const toggleRoadmapItem = useCallback(async (id: string) => {
    const item = roadmap.find((entry) => entry.id === id);
    if (!item) return;
    const nextStatus = item.status === "Completed" ? "Current" : "Completed";
    try {
      const response = await api.patch<ApiRecord>(`/roadmap/${id}/`, { status: nextStatus });
      if (response) {
        setRoadmap((items) => items.map((entry) => entry.id === id ? {
          ...entry,
          status: text(response.status, nextStatus) as RoadmapItem["status"],
        } : entry));
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not update roadmap item");
    }
  }, [roadmap, showToast]);

  const updateCertifications = useCallback(async (certs: Certification[]) => {
    try {
      const currentIds = new Set(certifications.map((item) => item.id));
      const nextIds = new Set(certs.map((item) => item.id));
      await Promise.all([
        ...certs.map((cert) => currentIds.has(cert.id)
          ? api.patch<ApiRecord>(`/certifications/${cert.id}/`, cert)
          : api.post<ApiRecord>("/certifications/", cert)),
        ...certifications.filter((cert) => !nextIds.has(cert.id)).map((cert) => api.delete(`/certifications/${cert.id}/`)),
      ]);
      const response = await api.get<unknown>("/certifications/");
      if (response) setCertifications(apiList<ApiRecord>(response).map(normalizeCertification));
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not update certifications");
      return false;
    }
  }, [certifications, showToast]);

  const deleteCertification = useCallback(async (id: string) => {
    try {
      await api.delete(`/certifications/${id}/`);
      setCertifications((items) => items.filter((item) => item.id !== id));
      showToast("Certificate deleted");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not delete certificate");
      return false;
    }
  }, [showToast]);

  const saveNote = useCallback(async (note: Note) => {
    try {
      const exists = notes.some((item) => item.id === note.id);
      const response = exists
        ? await api.patch<ApiRecord>(`/notes/${note.id}/`, toNotePayload(note))
        : await api.post<ApiRecord>("/notes/", toNotePayload(note));
      if (response) setNotes((items) => [normalizeNote(response), ...items.filter((item) => item.id !== note.id)]);
      showToast("Note saved");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save note");
      return false;
    }
  }, [notes, showToast]);

  const deleteNote = useCallback(async (id: string) => {
    try {
      await api.delete(`/notes/${id}`);
      setNotes((items) => items.filter((item) => item.id !== id));
      showToast("Note deleted");
    } catch {
      showToast("Could not delete note");
    }
  }, [showToast]);

  const toggleNoteFavorite = useCallback(async (id: string) => {
    try {
      const response = await api.patch<ApiRecord>(`/notes/${id}/favorite/`, {});
      if (response) setNotes((items) => items.map((item) => item.id === id ? normalizeNote(response) : item));
    } catch {
      showToast("Could not update note");
    }
  }, [showToast]);

  const toggleMaterialFavorite = useCallback(async (id: string) => {
    const material = studyMaterials.find((item) => item.id === id);
    if (!material) return;
    try {
      const response = await api.patch<ApiRecord>(`/materials/${id}/`, { favorite: !material.favorite });
      if (response) setStudyMaterials((items) => items.map((item) => item.id === id ? normalizeMaterial(response) : item));
    } catch {
      showToast("Could not update material");
    }
  }, [showToast, studyMaterials]);

  const toggleMaterialSaved = useCallback(async (id: string) => {
    try {
      const response = await api.patch<ApiRecord>(`/materials/${id}/save/`, {});
      if (response) setStudyMaterials((items) => items.map((item) => item.id === id ? normalizeMaterial(response) : item));
      showToast("Material saved status updated");
    } catch {
      showToast("Could not update material");
    }
  }, [showToast]);

  const toggleTask = useCallback(async (id: string) => {
    try {
      const response = await api.patch<ApiRecord>(`/tasks/${id}/toggle/`, {});
      if (response) setTasks((items) => items.map((item) => item.id === id ? normalizeTask(response) : item));
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not update task");
    }
  }, [api, setTasks, normalizeTask, showToast]);

  const addTask = useCallback(async (title: string, priority: ProductivityTask["priority"] = "medium") => {
    try {
      const response = await api.post<ApiRecord>("/tasks/", { title, priority, completed: false });
      if (!response) throw new Error("The server did not confirm the task was saved.");
      setTasks((items) => [normalizeTask(response), ...items]);
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save task");
      return false;
    }
  }, [showToast]);

  const deleteTask = useCallback(async (id: string) => {
    try {
      await api.delete(`/tasks/${id}/`);
      setTasks((items) => items.filter((item) => item.id !== id));
      showToast("Task deleted");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not delete task");
      return false;
    }
  }, [showToast]);

  const uploadDocument = useCallback(async (file: File, subject: string) => {
    const temporaryId = crypto.randomUUID();
    const newDoc: Document = {
      id: temporaryId,
      name: file.name,
      subject,
      uploadedAt: "Just now",
      status: "completed",
      summary: `Automated summary of ${file.name}: Key concepts and revision points extracted for ${subject}.`,
      keyPoints: [
        `Core topic definitions and formulas for ${subject}`,
        "Exam-frequent keywords identified",
        "Practice problems matching semester syllabus",
      ],
    };
    setDocuments((items) => [{ id: temporaryId, name: file.name, subject, uploadedAt: "Just now", status: "uploading" }, ...items]);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("subject", subject);
      const response = await api.upload<ApiRecord>("/documents/", formData);
      if (!response) throw new Error("Document upload returned no response");
      setDocuments((items) => [normalizeDocument(response), ...items.filter((item) => item.id !== temporaryId)]);
      showToast("Document uploaded");
    } catch {
      setDocuments((items) => items.map((item) => item.id === temporaryId ? { ...item, status: "failed" } : item));
      showToast("Could not upload document");
    }
  }, [showToast]);

  const updateStudent = useCallback(async (updates: Partial<Student>) => {
    try {
      let profileCompleteness = student.profileCompleteness;
      const response = await api.patch<ApiRecord>("/profile/", {
        ...(updates.name !== undefined ? { name: updates.name } : {}),
        ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
        ...(updates.location !== undefined ? { location: updates.location } : {}),
        ...(updates.college !== undefined ? { college: updates.college } : {}),
        ...(updates.course !== undefined ? { course: updates.course } : {}),
        ...(updates.level !== undefined ? { level: updates.level } : {}),
        ...(updates.semester !== undefined ? { semester: updates.semester } : {}),
        ...(updates.about !== undefined ? { about: updates.about } : {}),
        ...(updates.targetRole !== undefined ? { target_role: updates.targetRole } : {}),
        ...(updates.linkedin !== undefined ? { linkedin: updates.linkedin } : {}),
        ...(updates.github !== undefined ? { github: updates.github } : {}),
        ...(updates.portfolio !== undefined ? { portfolio: updates.portfolio } : {}),
      });
      if (response) {
        const rawProfile = response as ApiRecord;
        const profile = (rawProfile.data && typeof rawProfile.data === "object" ? rawProfile.data : rawProfile) as ApiRecord;
        profileCompleteness = number(profile.profile_completeness, profileCompleteness);
      }
      setStudent((current) => ({ ...current, ...updates, profileCompleteness }));
      showToast("Profile updated");
      return true;
    } catch {
      showToast("Could not update profile");
      return false;
    }
  }, [showToast, student.profileCompleteness]);

  const updateCareer = useCallback(async (updates: Partial<CareerProfile>) => {
    try {
      const response = await api.patch<CareerProfile>("/career/profile/me/", updates);
      setCareer((current) => response ?? { ...current, ...updates });
      if (updates.role) setStudent((s) => ({ ...s, targetRole: updates.role! }));
      showToast("Career profile updated");
      return true;
    } catch {
      showToast("Could not update career profile");
      return false;
    }
  }, [showToast]);

  const updateResume = useCallback(async (updates: Partial<ResumeData>) => {
    try {
      const response = await api.patch<ResumeData>("/career/resume/me/", updates);
      setResume((current) => response ?? { ...current, ...updates });
      showToast("Resume saved");
      return true;
    } catch {
      showToast("Could not save resume");
      return false;
    }
  }, [showToast]);

  const sendAiMessage = useCallback(async (message: string, context?: string) => {
    const studentMsg: AIMessage = {
      id: crypto.randomUUID(),
      role: "student",
      content: message,
      createdAt: "Now",
      context,
    };
    setAiMessages((items) => [...items, studentMsg]);


    try {
      const response = await api.post<ApiRecord>("/ai/chat/", {
        message,
        conversation_id: aiConversationId,
        context_text: `${context ?? ""}\nLearner profile & recent actions: ${(localStorage.getItem("studify_study_profile") ?? "").replace(/"dataUrl":"[^"]*"/g, "").slice(0, 2500)}`,
        context_areas: ["profile", "academics", "learning", "growth", "career", "discover"],
      });
      if (!response) throw new Error("AI service returned no response");
      const assistant = response.message as ApiRecord | undefined;
      if (!assistant) throw new Error("AI service returned an invalid response");
      setAiConversationId(text(response.conversation_id));
      setAiMessages((items) => [...items, {
        id: text(assistant.id, crypto.randomUUID()),
        role: "mentor",
        content: text(assistant.content),
        createdAt: text(assistant.created_at, "Now"),
        context,
        structured: assistant.structured as AIStructuredResponse | undefined,
        actions: Array.isArray(assistant.actions) ? assistant.actions.map(String) : [],
      }]);
      return true;
    } catch (e) {
      setAiMessages((items) => items.filter((item) => item.id !== studentMsg.id));
      // 429 = the student's own per-minute limit: say so instead of blaming the service
      showToast(e instanceof ApiError && e.status === 429 ? "You are sending messages too fast. Wait a few seconds and try again." : "The AI is busy or not reachable right now. Your question is saved in the box, try again in a moment.");
      return false;
    }
  }, [aiConversationId, showToast]);

  const clearAiConversation = useCallback(() => {
    setAiMessages([]);
    setAiConversationId(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      student, currentUser, career, theme, settings, isSettingsOpen, openSettings, closeSettings, updateSettings,
      assignments, notifications, opportunities, skills, notes,
      studyMaterials, documents, analytics, goals, tasks, projects, certifications, roadmap, aiMessages, resume,
      isAuthenticated, toast, login, register, logout, finishExternalLogin, completeAssignment, addAssignment, deleteAssignment,
      updateAssignment, markNotificationRead, markAllNotificationsRead, clearNotifications,
      toggleOpportunitySaved, updateApplicationStatus, updateSkill, addSkill, deleteSkill, addProject, deleteProject, addGoal, updateGoal, deleteGoal,
      completeGoal, toggleRoadmapItem, updateCertifications, deleteCertification, saveNote, deleteNote, toggleNoteFavorite,
      toggleMaterialFavorite, toggleMaterialSaved, toggleTask, addTask, deleteTask, uploadDocument,
      updateStudent, updateCareer, updateResume, sendAiMessage, clearAiConversation, getAuthError,
      showToast, clearToast: () => setToast(null),
      paperAttempts, recordPaperAttempt, savedPaperIds, togglePaperSaved,
      assignmentDrafts, saveAssignmentDraft, practicalSubmissions, savePracticalSubmission,
      examReadinessPercentage,
    }),
    [
      student, currentUser, career, theme, settings, isSettingsOpen, openSettings, closeSettings, updateSettings,
      assignments, notifications, opportunities, skills, notes,
      studyMaterials, documents, analytics, goals, tasks, projects, certifications, roadmap, aiMessages, resume,
      isAuthenticated, toast, login, register, logout, finishExternalLogin, completeAssignment, addAssignment, deleteAssignment,
      updateAssignment, markNotificationRead, markAllNotificationsRead, clearNotifications,
      toggleOpportunitySaved, updateApplicationStatus, updateSkill, addSkill, deleteSkill, addProject, deleteProject, addGoal, updateGoal, deleteGoal,
      completeGoal, toggleRoadmapItem, updateCertifications, deleteCertification, saveNote, deleteNote, toggleNoteFavorite,
      toggleMaterialFavorite, toggleMaterialSaved, toggleTask, addTask, deleteTask, uploadDocument,
      updateStudent, updateCareer, updateResume, sendAiMessage, clearAiConversation, getAuthError,
      showToast,
      paperAttempts, recordPaperAttempt, savedPaperIds, togglePaperSaved,
      assignmentDrafts, saveAssignmentDraft, practicalSubmissions, savePracticalSubmission,
      examReadinessPercentage,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-100 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg" role="status">
          {toast}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppContext must be used within AppProvider");
  return context;
}
