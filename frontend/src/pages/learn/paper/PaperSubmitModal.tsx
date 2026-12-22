import Modal from "../../../components/Modal";
import { Button } from "../../../components/ui";
import { type PaperSolverPage } from "./usePaperSolver";

export default function PaperSubmitModal({ pg }: { pg: PaperSolverPage }) {
  const { paper, secondsRemaining, confirmSubmitOpen, setConfirmSubmitOpen, attemptedCount, formatTimer, handleSubmit } = pg;
  return (
    <>
      {/* Submit Confirmation Modal */}
      <Modal open={confirmSubmitOpen} onClose={() => setConfirmSubmitOpen(false)} title="Submit this paper for evaluation?" description="Your answers will be graded against our structured rubrics and model solutions.">
        <div className="space-y-3">
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
            <p>
              <strong>Attempted:</strong> {attemptedCount} of {paper.questions.length} questions
            </p>
            <p className="mt-1">
              <strong>Unattempted:</strong> {paper.questions.length - attemptedCount} questions
            </p>
            <p className="mt-1">
              <strong>Time remaining:</strong> {formatTimer(secondsRemaining)}
            </p>
          </div>

          <p className="text-xs text-slate-500">Once submitted, you will receive your score breakdown, percentage, accuracy, and AI mistake analysis.</p>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setConfirmSubmitOpen(false)}>
              Continue Solving
            </Button>
            <Button onClick={handleSubmit}>Submit Paper</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
