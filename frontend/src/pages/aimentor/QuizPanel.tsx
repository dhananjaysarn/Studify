import { Check, FileQuestion, RotateCw } from "lucide-react";
import Card from "../../components/Card";
import { Badge, Button } from "../../components/ui";
import { type AIMentorPage } from "./useAIMentorPage";

export default function QuizPanel({ pg }: { pg: AIMentorPage }) {
  const { showToast, setMode, activeQuiz, currentQuestionIndex, selectedOption, setSelectedOption, quizScore, showExplanation, setShowExplanation, send, handleOptionSelect, handleNextQuestion } = pg;
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between border-b border-[var(--color-border-soft)] pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
            <FileQuestion size={22} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-text)]">Interactive Topic Quiz</h2>
            <p className="text-xs text-[var(--color-text-secondary)]">Test your mastery of core exam concepts with instant feedback.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="indigo">
            Score: {quizScore} / {activeQuiz?.length ?? 0}
          </Badge>
          <Button variant="secondary" size="sm" onClick={() => setMode("chat")}>
            Close Quiz
          </Button>
        </div>
      </div>

      {activeQuiz && activeQuiz.length > 0 ? (
        <div className="mt-6 space-y-5">
          <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
            <span>
              Question {currentQuestionIndex + 1} of {activeQuiz.length}
            </span>
            <span>{Math.round(((currentQuestionIndex + 1) / activeQuiz.length) * 100)}% Completed</span>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-base font-semibold text-[var(--color-text)]">{activeQuiz[currentQuestionIndex].question}</p>
          </div>

          <div className="space-y-2.5">
            {activeQuiz[currentQuestionIndex].options.map((option, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === activeQuiz[currentQuestionIndex].answerIndex;
              let optionStyle = "border-[var(--color-border)] hover:bg-slate-50 text-[var(--color-text-secondary)]";

              if (selectedOption !== null) {
                if (isCorrect) {
                  optionStyle = "border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold";
                } else if (isSelected) {
                  optionStyle = "border-red-400 bg-red-50 text-red-800";
                } else {
                  optionStyle = "border-[var(--color-border)] opacity-60 text-[var(--color-text-muted)]";
                }
              }

              return (
                <button key={option} type="button" onClick={() => handleOptionSelect(idx)} className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left text-sm transition ${optionStyle}`}>
                  <span>{option}</span>
                  {selectedOption !== null && isCorrect && <Check size={16} className="text-emerald-600" />}
                </button>
              );
            })}
          </div>

          {showExplanation && (
            <div className="rounded-xl border border-indigo-100 bg-[var(--color-primary-soft)]/60 p-4 text-xs leading-5 text-indigo-900">
              <p className="font-bold text-indigo-800">Explanation</p>
              <p className="mt-1">{activeQuiz[currentQuestionIndex].explanation}</p>
            </div>
          )}

          <div className="flex justify-between border-t border-[var(--color-border-soft)] pt-4">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedOption(null);
                setShowExplanation(false);
              }}
            >
              <RotateCw size={14} /> Try Again
            </Button>
            {currentQuestionIndex + 1 < activeQuiz.length ? (
              <Button size="sm" onClick={handleNextQuestion} disabled={selectedOption === null}>
                Next Question →
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  showToast(`Quiz completed! Final score: ${quizScore}/${activeQuiz.length}`);
                  setMode("chat");
                }}
              >
                Finish Quiz
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-[var(--color-text-secondary)]">No active quiz. Generate one from the chat or click below:</p>
          <Button
            className="mt-4"
            onClick={() => {
              send("Generate quiz questions on Deadlock Coffman conditions");
              setMode("chat");
            }}
          >
            Generate Sample Quiz
          </Button>
        </div>
      )}
    </Card>
  );
}
