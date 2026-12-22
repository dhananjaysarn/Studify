import { AlertTriangle, ArrowLeft, CheckCircle2, RotateCcw, Sparkles, TrendingUp } from "lucide-react";
import Card from "../../../components/Card";
import { Badge, Button } from "../../../components/ui";
import { type PaperSolverPage } from "./usePaperSolver";

export default function PaperResult({ pg }: { pg: PaperSolverPage }) {
  const { paper, onClose, onAskAi, completedAttempt, resetForRetry, retryWrongQuestionsOnly } = pg;
  if (!completedAttempt) return null;
  return (
    <div className="space-y-6">
      {/* Navigation & Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
        <div>
          <button type="button" onClick={onClose} className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800">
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
        <span className="font-semibold">Practice Evaluation Notice:</span> AI-assisted practice evaluation using standard marking rubrics. This is a formative practice assessment, not an official examination board
        result.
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
          <p className={`mt-1 text-2xl font-bold ${completedAttempt.percentage >= 70 ? "text-emerald-600" : completedAttempt.percentage >= 50 ? "text-amber-600" : "text-red-600"}`}>{completedAttempt.percentage}%</p>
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
              <Badge key={idx} tone="amber">
                {topic}
              </Badge>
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
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">Q{idx + 1}</span>
                  <Badge tone="slate">{q.topic}</Badge>
                  <Badge tone={q.difficulty === "Easy" ? "emerald" : q.difficulty === "Medium" ? "amber" : "violet"}>{q.difficulty}</Badge>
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
                    <p className="mt-1 whitespace-pre-wrap text-slate-600">{studentAnswer ? studentAnswer : <em className="text-slate-400">No answer written</em>}</p>
                  </div>

                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-indigo-900">Recommended Model Answer:</p>
                      {q.diagramRecommended && <span className="rounded bg-indigo-200/60 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">Diagram Recommended</span>}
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
                  onClick={() =>
                    onAskAi(
                      `Help me understand this question from ${paper.subject}: "${q.question}". My answer scored ${evaluation?.marksObtained}/${q.marks}. Explain the model solution and how to write it for maximum marks.`
                    )
                  }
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
