import { ExternalLink, Sparkles } from "lucide-react";
import Card from "../../../components/Card";
import { Badge, Button, ProgressBar } from "../../../components/ui";
import { type PaperSolverPage } from "./usePaperSolver";

export default function PaperWorkspace({ pg }: { pg: PaperSolverPage }) {
  const { paper, onAskAi, currentIndex, setCurrentIndex, answers, flagged, setConfirmSubmitOpen, currentQ, attemptedCount, handleSelectOption, handleTextAnswer, toggleFlag } = pg;
  return (
    <>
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
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${flagged[currentQ.id] ? "bg-amber-100 text-amber-800" : "border border-slate-200 text-slate-500 hover:bg-slate-50"}`}
                >
                  {flagged[currentQ.id] ? "★ Flagged for Review" : "Flag"}
                </button>
              </div>
            </div>

            {/* Question Text */}
            <p className="text-base font-medium leading-relaxed text-slate-900">{currentQ.question}</p>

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
                        isSelected ? "border-indigo-600 bg-indigo-50/70 font-semibold text-indigo-900 shadow-sm" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/50"
                      }`}
                    >
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isSelected ? "bg-indigo-600 text-white" : "border border-slate-300 text-slate-500"}`}>
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{optionText}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <label className="block text-xs font-medium text-slate-600">Write Your Answer (Markdown/text supported):</label>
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
            <Button variant="secondary" size="sm" disabled={currentIndex === 0} onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}>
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
                <button key={q.id} type="button" onClick={() => setCurrentIndex(idx)} className={`flex h-9 w-full items-center justify-center rounded-lg text-xs transition ${bg}`}>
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
              <a href={paper.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:underline">
                <ExternalLink size={12} /> Open Official Paper Portal
              </a>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
