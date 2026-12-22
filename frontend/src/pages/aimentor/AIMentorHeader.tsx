
import { Badge } from "../../components/ui";
import { type AIMentorPage } from "./useAIMentorPage";

export default function AIMentorHeader({ pg }: { pg: AIMentorPage }) {
  const { student, mode, setMode, activeQuiz, activeFlashcards, activeStudyPlan, send } = pg;
  return (
    <>
      {/* Header OS Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">AI Tutor & Mentor</span>
            <Badge tone="emerald">Active</Badge>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--color-text)]">Student AI Tutor & Doubt Solver</h1>
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
            Personalized for {student.name} · Semester {student.semester} · Target: {student.targetRole}
          </p>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
          <button
            type="button"
            onClick={() => setMode("chat")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${mode === "chat" ? "bg-[var(--color-primary)] text-[var(--color-surface)]" : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)]"}`}
          >
            Chat & Tutor
          </button>
          <button
            type="button"
            onClick={() => setMode("doubt")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${mode === "doubt" ? "bg-[var(--color-primary)] text-[var(--color-surface)]" : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)]"}`}
          >
            Doubt Solver
          </button>
          <button
            type="button"
            onClick={() => {
              if (!activeQuiz) {
                send("Generate quiz questions on Deadlock Coffman conditions");
              }
              setMode("quiz");
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${mode === "quiz" ? "bg-[var(--color-primary)] text-[var(--color-surface)]" : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)]"}`}
          >
            Interactive Quiz
          </button>
          <button
            type="button"
            onClick={() => {
              if (!activeFlashcards) {
                send("Create flashcards for Database Normalization 1NF to BCNF");
              }
              setMode("flashcards");
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${mode === "flashcards" ? "bg-[var(--color-primary)] text-[var(--color-surface)]" : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)]"}`}
          >
            Flashcards
          </button>
          <button
            type="button"
            onClick={() => {
              if (!activeStudyPlan) {
                send("Create a 3-day revision plan for my upcoming exams");
              }
              setMode("study-plan");
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${mode === "study-plan" ? "bg-[var(--color-primary)] text-[var(--color-surface)]" : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)]"}`}
          >
            Study Plan
          </button>
        </div>
      </div>
    </>
  );
}
