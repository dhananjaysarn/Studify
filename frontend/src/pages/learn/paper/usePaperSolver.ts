import { useEffect, useState } from "react";
import { type PaperAttempt, type QuestionPaper } from "../../../types";
import { evaluatePaperSubmission } from "../../../utils/markingEngine";

export interface PaperSolverProps {
  paper: QuestionPaper;
  onClose: () => void;
  onRecordAttempt: (attempt: PaperAttempt) => void;
  onAskAi: (prompt: string) => void;
}

export function usePaperSolver(props: PaperSolverProps) {
  const { paper, onClose, onRecordAttempt, onAskAi } = props;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsRemaining, setSecondsRemaining] = useState(paper.durationMinutes * 60);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [completedAttempt, setCompletedAttempt] = useState<PaperAttempt | null>(null);

  // Timer effect
  useEffect(() => {
    if (completedAttempt || isTimerPaused) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [completedAttempt, isTimerPaused]);

  const currentQ = paper.questions[currentIndex];
  const attemptedCount = Object.keys(answers).filter((k) => (answers[k] || "").trim().length > 0).length;

  const formatTimer = (totalSec: number) => {
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const isTimeLow = secondsRemaining < 300 && secondsRemaining > 0; // Less than 5 mins

  const handleSelectOption = (idx: number) => {
    setAnswers((prev) => ({ ...prev, [currentQ.id]: String(idx) }));
  };

  const handleTextAnswer = (text: string) => {
    setAnswers((prev) => ({ ...prev, [currentQ.id]: text }));
  };

  const toggleFlag = (id: string) => {
    setFlagged((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmit = () => {
    setConfirmSubmitOpen(false);
    const timeUsed = paper.durationMinutes * 60 - secondsRemaining;
    const attempt = evaluatePaperSubmission({
      paperId: paper.id,
      paperTitle: paper.title,
      subject: paper.subject,
      subjectId: paper.subjectId,
      questions: paper.questions,
      answers,
      timeUsedSeconds: Math.max(1, timeUsed),
    });

    setCompletedAttempt(attempt);
    onRecordAttempt(attempt);
  };

  const resetForRetry = () => {
    setAnswers({});
    setFlagged({});
    setSecondsRemaining(paper.durationMinutes * 60);
    setIsTimerPaused(false);
    setCurrentIndex(0);
    setCompletedAttempt(null);
  };

  const retryWrongQuestionsOnly = () => {
    if (!completedAttempt) return;
    const wrongQIds = Object.keys(completedAttempt.evaluations).filter((qId) => completedAttempt.evaluations[qId].status !== "correct");
    // Clear answers for wrong questions
    setAnswers((prev) => {
      const next = { ...prev };
      for (const qId of wrongQIds) {
        delete next[qId];
      }
      return next;
    });
    setCompletedAttempt(null);
    setSecondsRemaining(Math.min(paper.durationMinutes * 60, wrongQIds.length * 5 * 60));
    // Find index of first wrong question
    const firstWrongIdx = paper.questions.findIndex((q) => wrongQIds.includes(q.id));
    if (firstWrongIdx !== -1) setCurrentIndex(firstWrongIdx);
  };

  // ==========================================
  // VIEW: COMPLETED ATTEMPT & MISTAKE ANALYSIS
  // ==========================================
  return {
    paper,
    onClose,
    onRecordAttempt,
    onAskAi,
    currentIndex,
    setCurrentIndex,
    answers,
    setAnswers,
    flagged,
    setFlagged,
    secondsRemaining,
    setSecondsRemaining,
    isTimerPaused,
    setIsTimerPaused,
    confirmSubmitOpen,
    setConfirmSubmitOpen,
    completedAttempt,
    setCompletedAttempt,
    currentQ,
    attemptedCount,
    formatTimer,
    isTimeLow,
    handleSelectOption,
    handleTextAnswer,
    toggleFlag,
    handleSubmit,
    resetForRetry,
    retryWrongQuestionsOnly,
  };
}

export type PaperSolverPage = ReturnType<typeof usePaperSolver>;
