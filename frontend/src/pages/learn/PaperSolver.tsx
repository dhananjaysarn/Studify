import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Card from "../../components/Card";
import Modal from "../../components/Modal";
import { Badge, Button, ProgressBar } from "../../components/ui";
import type { PaperAttempt, QuestionPaper } from "../../types";
import { evaluatePaperSubmission } from "../../utils/markingEngine";

interface PaperSolverProps {
  paper: QuestionPaper;
  onClose: () => void;
  onRecordAttempt: (attempt: PaperAttempt) => void;
  onAskAi: (prompt: string) => void;
}

export default function PaperSolver({
  paper,
  onClose,
  onRecordAttempt,
  onAskAi,
}: PaperSolverProps) {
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
    const wrongQIds = Object.keys(completedAttempt.evaluations).filter(
      (qId) => completedAttempt.evaluations[qId].status !== "correct"
    );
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
  if (completedAttempt) {
    return (
      <div className="space-y-6">
        {/* Navigation & Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
          <div>
            <button
              type="button"
              onClick={onClose}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft size={14} /> Back to Papers
            </button>
            <h2 className="text-xl font-bold text-slate-900">{completedAttempt.paperTitle}</h2>
            <p className="text-xs text-slate-500">
              Evaluated on {completedAttempt.date} · {paper.board}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={resetForRetry}>
              <RotateCcw size={14} /> Retry Full Paper
            </Button>
            {completedAttempt.incorrectCount > 0 && (
              <Button size="sm" onClick={retryWrongQuestionsOnly}>
                Retry {completedAttempt.incorrectCount} Wrong Question(s)
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onAskAi(`Analyze my exam attempt on ${paper.subject}: score ${completedAttempt.marksObtained}/${completedAttempt.totalMarks}, weak topics: ${completedAttempt.weakTopics.join(", ")}`)}
            >
              <Sparkles size={14} /> Ask AI to Review
            </Button>
          </div>
        </div>

        {/* Academic Integrity Disclaimer Banner */}
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs text-indigo-900">
          <span className="font-semibold">Practice Evaluation Notice:</span> AI-assisted practice evaluation using standard marking rubrics. This is a formative practice assessment, not an official examination board result.
        </div>

        {/* High-Level Score Stats Card */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Card className="p-4 text-center">
            <p className="text-xs text-slate-400">Score</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {completedAttempt.marksObtained} <span className="text-sm font-normal text-slate-400">/ {completedAttempt.totalMarks}</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-500">{completedAttempt.percentage}% marks</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-xs text-slate-400">Percentage</p>
            <p className={`mt-1 text-2xl font-bold ${completedAttempt.percentage >= 70 ? "text-emerald-600" : completedAttempt.percentage >= 50 ? "text-amber-600" : "text-red-600"}`}>
              {completedAttempt.percentage}%
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Grade: {completedAttempt.estimatedGrade}</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-xs text-slate-400">Accuracy</p>
            <p className="mt-1 text-2xl font-bold text-indigo-600">{completedAttempt.accuracy}%</p>
            <p className="mt-1 text-[11px] text-slate-500">of attempted items</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-xs text-slate-400">Correct</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{completedAttempt.correctCount}</p>
            <p className="mt-1 text-[11px] text-slate-500">Full or majority marks</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-xs text-slate-400">Needs Work</p>
            <p className="mt-1 text-2xl font-bold text-red-600">{completedAttempt.incorrectCount}</p>
            <p className="mt-1 text-[11px] text-slate-500">Lost marks</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-xs text-slate-400">Time Used</p>
            <p className="mt-1 text-xl font-bold text-slate-800">
              {Math.floor(completedAttempt.timeUsedSeconds / 60)}m {completedAttempt.timeUsedSeconds % 60}s
            </p>
            <p className="mt-1 text-[11px] text-slate-500">of {paper.durationMinutes}m allotted</p>
          </Card>
        </div>

        {/* Mistake Analysis & AI Recommendations */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-indigo-600" />
              <h3 className="font-semibold text-slate-900">What You Did Well</h3>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {completedAttempt.strengths.map((s, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-600" />
              <h3 className="font-semibold text-slate-900">Areas to Improve & Weak Topics</h3>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {completedAttempt.weakTopics.map((topic, idx) => (
                <Badge key={idx} tone="amber">{topic}</Badge>
              ))}
            </div>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {completedAttempt.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-semibold text-indigo-600">•</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Question-by-Question Detailed Review */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Question-by-Question Breakdown</h3>
            <span className="text-xs text-slate-500">{paper.questions.length} total questions</span>
          </div>

          {paper.questions.map((q, idx) => {
            const evaluation = completedAttempt.evaluations[q.id];
            const studentAnswer = completedAttempt.studentAnswers[q.id];

            const isCorrect = evaluation?.status === "correct";
            const isPartial = evaluation?.status === "partially_correct";
            const isUnattempted = evaluation?.status === "unattempted";

            return (
              <Card key={q.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                      Q{idx + 1}
                    </span>
                    <Badge tone="slate">{q.topic}</Badge>
                    <Badge tone={q.difficulty === "Easy" ? "emerald" : q.difficulty === "Medium" ? "amber" : "violet"}>
                      {q.difficulty}
                    </Badge>
                    <span className="text-xs text-slate-400">({q.marks} Marks)</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge tone={isCorrect ? "emerald" : isPartial ? "amber" : isUnattempted ? "slate" : "red"}>
                      {isCorrect ? "Correct" : isPartial ? "Partially Correct" : isUnattempted ? "Unattempted" : "Incorrect"}
                    </Badge>
                    <span className="text-sm font-semibold text-slate-800">
                      {evaluation ? evaluation.marksObtained : 0} / {q.marks} Marks
                    </span>
                  </div>
                </div>

                <div className="mt-3">
                  <p className="font-medium text-slate-900">{q.question}</p>
                </div>

                {/* MCQ Options Display */}
                {q.type === "MCQ" && q.options && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const isChosen = studentAnswer === String(optIdx);
                      const isTheCorrect = String(q.correctAnswer) === String(optIdx);
                      let style = "border-slate-200 bg-white text-slate-700";
                      if (isTheCorrect) {
                        style = "border-emerald-500 bg-emerald-50 text-emerald-900 font-medium";
                      } else if (isChosen && !isTheCorrect) {
                        style = "border-red-400 bg-red-50 text-red-900";
                      }
                      return (
                        <div key={optIdx} className={`rounded-lg border p-2.5 text-xs ${style}`}>
                          <span className="font-bold mr-1.5">{String.fromCharCode(65 + optIdx)}.</span>
                          {opt}
                          {isChosen && !isTheCorrect && <span className="ml-2 font-bold text-red-600">(Your choice)</span>}
                          {isTheCorrect && <span className="ml-2 font-bold text-emerald-600">✓ Correct</span>}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Subjective Student Answer & Model Answer */}
                {q.type !== "MCQ" && (
                  <div className="mt-4 space-y-3">
                    <div className="rounded-xl bg-slate-50 p-3 text-xs">
                      <p className="font-semibold text-slate-700">Your Submitted Answer:</p>
                      <p className="mt-1 whitespace-pre-wrap text-slate-600">
                        {studentAnswer ? studentAnswer : <em className="text-slate-400">No answer written</em>}
                      </p>
                    </div>

                    <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-indigo-900">Recommended Model Answer:</p>
                        {q.diagramRecommended && (
                          <span className="rounded bg-indigo-200/60 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                            Diagram Recommended
                          </span>
                        )}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-indigo-950/80">{q.modelAnswer}</p>
                    </div>
                  </div>
                )}

                {/* Rubric Breakdown (if available) */}
                {evaluation?.rubricScores && evaluation.rubricScores.length > 0 && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-xs">
                    <p className="font-semibold text-slate-700">Practice Rubric Breakdown:</p>
                    <div className="mt-2 space-y-1.5">
                      {evaluation.rubricScores.map((rubric, rIdx) => (
                        <div key={rIdx} className="flex items-center justify-between text-slate-600">
                          <span>{rubric.criterion}</span>
                          <span className="font-medium text-slate-800">
                            {rubric.awarded} / {rubric.maxMarks} m
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI Explanation & Feedback */}
                <div className="mt-3 text-xs text-slate-600">
                  <p className="font-semibold text-slate-700">Evaluation Insight:</p>
                  <p className="mt-0.5 text-slate-500">{evaluation?.feedback || q.explanation}</p>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Key terms:</span>
                    {q.keywords.map((kw) => (
                      <span key={kw} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                        {kw}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onAskAi(`Help me understand this question from ${paper.subject}: "${q.question}". My answer scored ${evaluation?.marksObtained}/${q.marks}. Explain the model solution and how to write it for maximum marks.`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    <Sparkles size={13} /> Ask AI to Explain
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: LIVE PAPER SOLVER WORKSPACE
  // ==========================================
  return (
    <div className="space-y-4">
      {/* Header bar with Timer & Submit */}
      <div className="sticky top-0 z-20 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-md backdrop-blur-md sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Back"
            >
              <ArrowLeft size={16} />
            </button>
            <h2 className="font-semibold text-slate-900">{paper.title}</h2>
          </div>
          <p className="text-xs text-slate-500">
            {paper.subject} · {paper.board} · Total Marks: {paper.totalMarks}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Timer Display */}
          <div
            className={`flex items-center gap-2 rounded-xl px-3 py-1.5 font-mono text-sm font-semibold ${
              isTimeLow
                ? "bg-red-50 text-red-600 animate-pulse border border-red-200"
                : "bg-slate-100 text-slate-800"
            }`}
          >
            <Clock size={16} className={isTimeLow ? "text-red-500" : "text-slate-500"} />
            <span>{formatTimer(secondsRemaining)}</span>
          </div>

          <button
            type="button"
            onClick={() => setIsTimerPaused(!isTimerPaused)}
            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            {isTimerPaused ? "Resume" : "Pause"}
          </button>

          <Button size="sm" onClick={() => setConfirmSubmitOpen(true)}>
            Submit Paper
          </Button>
        </div>
      </div>

      {isTimeLow && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          <AlertTriangle size={16} className="shrink-0 text-amber-600" />
          <span>Warning: Less than 5 minutes remaining! Review your answers and submit before the timer expires.</span>
        </div>
      )}

      {/* Main Workspace: Left Question View / Right Question Palette */}
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        {/* Active Question Box */}
        <Card className="flex flex-col justify-between p-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-indigo-50 px-3 py-1 text-sm font-bold text-indigo-700">
                  Question {currentIndex + 1} of {paper.questions.length}
                </span>
                <Badge tone="slate">{currentQ.type}</Badge>
                <Badge tone="indigo">{currentQ.topic}</Badge>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">{currentQ.marks} Marks</span>
                <button
                  type="button"
                  onClick={() => toggleFlag(currentQ.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    flagged[currentQ.id]
                      ? "bg-amber-100 text-amber-800"
                      : "border border-slate-200 text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {flagged[currentQ.id] ? "★ Flagged for Review" : "Flag"}
                </button>
              </div>
            </div>

            {/* Question Text */}
            <p className="text-base font-medium leading-relaxed text-slate-900">
              {currentQ.question}
            </p>

            {currentQ.answerStructureTip && (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-xs text-indigo-900">
                <span className="font-semibold">Answer Strategy: </span>
                {currentQ.answerStructureTip}
              </div>
            )}

            {/* Answer Input Area */}
            {currentQ.type === "MCQ" && currentQ.options ? (
              <div className="mt-4 space-y-2.5">
                {currentQ.options.map((optionText, optIdx) => {
                  const isSelected = answers[currentQ.id] === String(optIdx);
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelectOption(optIdx)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/70 font-semibold text-indigo-900 shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/50"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isSelected ? "bg-indigo-600 text-white" : "border border-slate-300 text-slate-500"
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{optionText}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <label className="block text-xs font-medium text-slate-600">
                  Write Your Answer (Markdown/text supported):
                </label>
                <textarea
                  value={answers[currentQ.id] || ""}
                  onChange={(e) => handleTextAnswer(e.target.value)}
                  placeholder={`Write your structured response for ${currentQ.marks} marks...\n• State definitions clearly\n• Provide bullet points and concrete steps\n• Mention diagram or working if applicable`}
                  className="min-h-48 w-full rounded-xl border border-slate-200 p-3 text-sm leading-relaxed outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{(answers[currentQ.id] || "").length} characters</span>
                  <span>Practice mode: AI rubric evaluates keywords, completeness, and clarity</span>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Controls */}
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
            <Button
              variant="secondary"
              size="sm"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            >
              Previous Question
            </Button>

            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onAskAi(`I am practicing this ${paper.subject} exam question: "${currentQ.question}". Without giving away the whole answer, give me a subtle hint and key concepts to cover.`)}
              >
                <Sparkles size={14} /> Get AI Hint
              </Button>
              {currentIndex < paper.questions.length - 1 ? (
                <Button size="sm" onClick={() => setCurrentIndex((prev) => Math.min(paper.questions.length - 1, prev + 1))}>
                  Next Question
                </Button>
              ) : (
                <Button size="sm" onClick={() => setConfirmSubmitOpen(true)}>
                  Review & Submit
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Right Palette: Question Navigator */}
        <Card className="p-4">
          <h3 className="font-semibold text-slate-900">Question Palette</h3>
          <p className="text-xs text-slate-500">
            Attempted: {attemptedCount} / {paper.questions.length}
          </p>

          <div className="mt-3">
            <ProgressBar value={Math.round((attemptedCount / paper.questions.length) * 100)} tone="indigo" />
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2">
            {paper.questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const hasAnswer = (answers[q.id] || "").trim().length > 0;
              const isFlag = flagged[q.id];

              let bg = "bg-slate-100 text-slate-700 hover:bg-slate-200";
              if (isCurrent) {
                bg = "ring-2 ring-indigo-600 bg-indigo-600 text-white font-bold";
              } else if (isFlag) {
                bg = "bg-amber-100 text-amber-900 border border-amber-300 font-medium";
              } else if (hasAnswer) {
                bg = "bg-emerald-100 text-emerald-900 font-medium";
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`flex h-9 w-full items-center justify-center rounded-lg text-xs transition ${bg}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-6 space-y-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-emerald-100 border border-emerald-300" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-amber-100 border border-amber-300" />
              <span>Flagged for review</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-slate-100" />
              <span>Unattempted</span>
            </div>
          </div>

          {paper.officialUrl && (
            <div className="mt-6 border-t border-slate-100 pt-3">
              <a
                href={paper.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:underline"
              >
                <ExternalLink size={12} /> Open Official Paper Portal
              </a>
            </div>
          )}
        </Card>
      </div>

      {/* Submit Confirmation Modal */}
      <Modal
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        title="Submit this paper for evaluation?"
        description="Your answers will be graded against our structured rubrics and model solutions."
      >
        <div className="space-y-3">
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
            <p><strong>Attempted:</strong> {attemptedCount} of {paper.questions.length} questions</p>
            <p className="mt-1"><strong>Unattempted:</strong> {paper.questions.length - attemptedCount} questions</p>
            <p className="mt-1"><strong>Time remaining:</strong> {formatTimer(secondsRemaining)}</p>
          </div>

          <p className="text-xs text-slate-500">
            Once submitted, you will receive your score breakdown, percentage, accuracy, and AI mistake analysis.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setConfirmSubmitOpen(false)}>
              Continue Solving
            </Button>
            <Button onClick={handleSubmit}>
              Submit Paper
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
