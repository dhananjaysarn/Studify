import { answerStyle } from "../components/AnswerStyle";
import { api, withAiRetry } from "./api";
import { logSignal } from "../store/studyProfile";
import type { StudyProfile } from "../store/studyProfile";

export type AiTask =
  | "doubt" | "quiz" | "flashcards" | "study_plan" | "syllabus" | "repeated_topics" | "paper_answers"
  | "results_tips" | "career_roadmap" | "interview_questions" | "interview_feedback" | "assist" | "exam_questions";

/** Real Gemini-backed call. No canned answers: if the backend is down, the caller shows the error. */
export async function runAiTask<T = any>(task: AiTask, input: unknown, profile: StudyProfile, extra: Record<string, unknown> = {}): Promise<T> {
  if (!api.isConfigured) throw new Error("Backend not connected. Set VITE_API_URL in .env and start Django.");
  logSignal(task, JSON.stringify(input).slice(0, 100)); // adaptive: AI sees what the learner actually does
  const res = await withAiRetry(() => api.post<{ result: T }>("/ai/tools/", {
    task, input, ...answerStyle(), learner: { ...profile.learner, links: profile.links }, signals: profile.signals.slice(-15), ...extra,
  }));
  return res!.result;
}
