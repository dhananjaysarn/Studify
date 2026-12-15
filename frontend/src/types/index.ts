export type Priority = "high" | "medium" | "low";
export type AssignmentStatus = "not_started" | "in_progress" | "completed";
export type OpportunityType =
  | "Internship"
  | "Scholarship"
  | "Job"
  | "Hackathon"
  | "Competition"
  | "Certification"
  | "Course";
export type ApplicationStatus =
  | "New"
  | "Saved"
  | "Interested"
  | "Applied"
  | "Interview"
  | "Selected"
  | "Rejected"
  | "Expired";
export type MaterialType =
  | "PDF"
  | "Notes"
  | "Video"
  | "Lecture"
  | "Presentation"
  | "Document"
  | "Previous Question Paper"
  | "Reference Link";
export type GoalCategory = "academic" | "technical" | "personal" | "career";
export type GoalStatus = "not_started" | "in_progress" | "completed" | "on_track";
export type RoadmapStatus = "Completed" | "Current" | "Next" | "Upcoming";
export type EligibilityMatch = "Likely Match" | "Potential Match" | "Missing Requirement" | "Needs Verification";
export type NotificationType = "assignment" | "exam" | "opportunity" | "learning" | "career" | "attendance" | "goal" | "ai";

export interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
  avatar?: string;
}

export interface Student {
  id: string;
  personalId?: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  college: string;
  course: string;
  level: string;
  semester: string;
  about: string;
  profileCompleteness: number;
  targetRole: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
}

export interface AcademicProfile {
  semester: string;
  cgpa: number;
  attendanceTarget: number;
  overallAttendance: number;
  alerts: string[];
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  faculty: string;
  progress: number;
  attendance: number;
  currentTopic: string;
  nextAction: string;
  syllabusTotal: number;
  syllabusCompleted: number;
}

export interface AttendanceRecord {
  subjectId: string;
  subject: string;
  attended: number;
  total: number;
  percentage: number;
  warning: boolean;
  classesRequired: number;
}

export interface TimetableItem {
  id: string;
  day: string;
  subject: string;
  time: string;
  room: string;
  faculty: string;
}

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  subjectId: string;
  deadline: string;
  status: AssignmentStatus;
  priority: Priority;
  progress: number;
  description?: string;
}

export interface Exam {
  id: string;
  subject: string;
  subjectId: string;
  date: string;
  time: string;
  type: string;
  progress: number;
  syllabus: string[];
}

export interface Result {
  id: string;
  subject: string;
  marks: number;
  grade: string;
  semester: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  type: MaterialType;
  subject: string;
  subjectId: string;
  description: string;
  source: string;
  date: string;
  size?: string;
  duration?: string;
  tags: string[];
  favorite: boolean;
  saved: boolean;
  url?: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  subject: string;
  tags: string[];
  favorite: boolean;
  updatedAt: string;
}

export interface Document {
  id: string;
  name: string;
  subject: string;
  uploadedAt: string;
  status: "uploading" | "analyzing" | "completed" | "failed";
  summary?: string;
  keyPoints?: string[];
}

export interface LearningResource {
  id: string;
  title: string;
  type: MaterialType;
  subject: string;
  date: string;
  progress: number;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  level: string;
  progress: number;
  target: number;
  evidence?: string;
  required?: boolean;
}

export interface SkillGap {
  skill: string;
  required: number;
  current: number;
  priority: Priority;
  recommendation: string;
}

export interface RoadmapItem {
  id: string;
  title: string;
  status: RoadmapStatus;
  stage: number;
  dependencies?: string[];
  resources?: string[];
}

export interface Goal {
  id: string;
  title: string;
  category: GoalCategory;
  timeframe: string;
  deadline?: string;
  progress: number;
  status: GoalStatus;
  priority: Priority;
}

export interface ProductivityTask {
  id: string;
  title: string;
  priority: Priority;
  completed: boolean;
  dueDate?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  role: string;
  progress: number;
  status: string;
  milestones: string[];
  links?: { label: string; url: string }[];
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  status: "Completed" | "In progress" | "Planned";
  progress: number;
  date?: string;
  credential?: string;
  skills: string[];
  officialUrl?: string;
}

export interface Opportunity {
  id: string;
  applicationId?: string;
  title: string;
  organization: string;
  type: OpportunityType;
  location: string;
  mode: "Remote" | "On-site" | "Hybrid";
  deadline: string;
  eligibility: string;
  requirements: string[];
  skills: string[];
  description: string;
  match: number;
  reason: string;
  eligibilityMatch: EligibilityMatch;
  missingRequirements?: string[];
  applicationStatus: ApplicationStatus;
  officialUrl?: string;
  lastVerified?: string;
  category?: string;
  source?: string;
  amount?: string;
  benefits?: string;
  theme?: string;
  teamRequirement?: string;
  level?: string;
  duration?: string;
  isFree?: boolean;
  syllabus?: string[];
  whyMatches?: string[];
  createdAt: string;
}

export interface OpportunityApplication {
  opportunityId: string;
  status: ApplicationStatus;
  updatedAt: string;
  nextAction?: string;
}

export interface CareerProfile {
  role: string;
  industry: string;
  readiness: number;
  targetDate: string;
  careerGoal: string;
  matchScore: number;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  type: NotificationType;
  read: boolean;
  timestamp: string;
  link?: string;
}

export interface AIMessage {
  id: string;
  role: "student" | "mentor";
  content: string;
  createdAt: string;
  actions?: string[];
  context?: string;
  structured?: AIStructuredResponse;
}

export interface AIStructuredResponse {
  answer?: string;
  explanation?: string;
  example?: string;
  keyPoints?: string[];
  examAnswer?: string;
  relatedConcepts?: string[];
  quizQuestions?: { question: string; options: string[]; answerIndex: number; explanation: string }[];
  flashcards?: { front: string; back: string }[];
  studyPlan?: { day: string; task: string; time: string }[];
}

export interface AIConversation {
  id: string;
  title: string;
  messages: AIMessage[];
  createdAt: string;
  context?: string;
}

export interface ResumeData {
  summary: string;
  education: { institution: string; degree: string; year: string }[];
  achievements: string[];
  links: { label: string; url: string }[];
}

export interface SearchResult {
  id: string;
  name: string;
  type: string;
  path: string;
  detail?: string;
}

export interface UserSettings {
  theme: "light" | "dark";
  notifications: boolean;
  emailDigest: boolean;
  reducedMotion: boolean;
  privacyMode: boolean;
}

// ============================================================
// LEARN / EXAM PREPARATION / ACADEMIC INTELLIGENCE TYPES
// ============================================================

export type QuestionType = "MCQ" | "TrueFalse" | "ShortAnswer" | "LongAnswer";
export type QuestionDifficulty = "Easy" | "Medium" | "Hard" | "Exam Level";
export type QuestionImportance = "Very Important" | "Important" | "Practice";

export interface EvaluationRubricItem {
  criterion: string;
  marks: number;
  description?: string;
}

export interface PaperQuestion {
  id: string;
  subjectId: string;
  subject: string;
  topic: string;
  question: string;
  type: QuestionType;
  marks: number;
  difficulty: QuestionDifficulty;
  options?: string[];
  correctAnswer?: string | number;
  modelAnswer: string;
  explanation: string;
  keywords: string[];
  rubric?: EvaluationRubricItem[];
  diagramRecommended?: boolean;
  diagramDescription?: string;
  answerStructureTip?: string;
  frequency?: number;
  recurrenceLabel?: string;
  yearsAsked?: number[];
  officialUrl?: string;
}

export interface QuestionPaper {
  id: string;
  title: string;
  subjectId: string;
  subject: string;
  year: number;
  semester: string;
  examType: "Annual" | "Mid-term" | "Winter" | "Summer" | "Model Exam";
  totalMarks: number;
  durationMinutes: number;
  board: string; // e.g. "MSBTE / University"
  pattern: string; // e.g. "I-Scheme / K-Scheme"
  officialUrl?: string;
  source: string;
  description: string;
  questions: PaperQuestion[];
}

export interface QuestionEvaluation {
  questionId: string;
  marksObtained: number;
  maxMarks: number;
  status: "correct" | "partially_correct" | "incorrect" | "unattempted";
  feedback: string;
  rubricScores?: { criterion: string; awarded: number; maxMarks: number }[];
  matchedKeywords?: string[];
  missingConcepts?: string[];
}

export interface PaperAttempt {
  id: string;
  paperId: string;
  paperTitle: string;
  subject: string;
  subjectId: string;
  date: string;
  timeUsedSeconds: number;
  totalMarks: number;
  marksObtained: number;
  percentage: number;
  accuracy: number;
  correctCount: number;
  incorrectCount: number;
  attemptedCount: number;
  unattemptedCount: number;
  estimatedGrade: string;
  studentAnswers: Record<string, string>;
  evaluations: Record<string, QuestionEvaluation>;
  strengths: string[];
  weakTopics: string[];
  mistakes: string[];
  recommendations: string[];
}

export interface ImportantQuestion {
  id: string;
  subjectId: string;
  subject: string;
  topic: string;
  question: string;
  marks: number;
  importance: QuestionImportance;
  frequency: number;
  recurrenceLabel: string;
  yearsAsked: number[];
  difficulty: QuestionDifficulty;
  recommendedAnswerLength: string;
  shortAnswer: string;
  examAnswer: string;
  keyPoints: string[];
  example?: string;
  diagramRecommended?: boolean;
  diagramSuggestion?: string;
  keywords: string[];
  answerStructureAdvice: {
    marksLabel: string;
    structure: string;
  };
}

export interface PracticalLab {
  id: string;
  subjectId: string;
  subject: string;
  title: string;
  objective: string;
  requirements: string[];
  problemStatement: string;
  expectedOutput: string;
  steps: string[];
  starterCode?: string;
  sampleSolution?: string;
  testCases?: { input: string; expected: string }[];
}

export interface PracticalSubmission {
  practicalId: string;
  code: string;
  output: string;
  status: "not_started" | "draft" | "passed" | "failed";
  lastTestedAt?: string;
  notes?: string;
}

export interface ExternalResource {
  id: string;
  subjectId: string;
  subject: string;
  title: string;
  provider: string; // "NPTEL" | "SWAYAM" | "GeeksforGeeks" | "MIT OCW" | "MDN" | "Official Docs"
  description: string;
  url?: string;
  category: "Official Documentation" | "Government / Board" | "Video Lecture" | "Tutorial & Practice" | "Reference Standards";
  recommendedReason: string;
  isOfficial?: boolean;
}

export interface ExamReadinessMetrics {
  readinessPercentage: number;
  strongSubjects: { name: string; score: number }[];
  weakSubjects: { name: string; score: number; keyTopicToRevise: string }[];
  upcomingExam: { subject: string; date: string; daysRemaining: number };
  recommendedNextAction: { title: string; subtitle: string; actionTab: string; actionId?: string };
}
