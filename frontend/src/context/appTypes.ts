import type {
  AIMessage,
  AppNotification,
  ApplicationStatus,
  Assignment,
  CareerProfile,
  Certification,
  Document,
  Goal,
  Note,
  Opportunity,
  PaperAttempt,
  PracticalSubmission,
  ProductivityTask,
  Project,
  ResumeData,
  RoadmapItem,
  Skill,
  Student,
  StudyMaterial,
  User,
  UserSettings,
} from "../types";

export type Theme = "light" | "dark";

export type AppContextValue = {
  loadFailed: string[];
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
