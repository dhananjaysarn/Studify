import { AlertTriangle, ArrowLeft, Clock } from "lucide-react";
import { Button } from "../../../components/ui";
import { type PaperSolverPage } from "./usePaperSolver";

export default function PaperHeader({ pg }: { pg: PaperSolverPage }) {
  const { paper, onClose, secondsRemaining, isTimerPaused, setIsTimerPaused, setConfirmSubmitOpen, formatTimer, isTimeLow } = pg;
  return (
    <>
      {/* Header bar with Timer & Submit */}
      <div className="sticky top-0 z-20 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-md backdrop-blur-md sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Back">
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
          <div className={`flex items-center gap-2 rounded-xl px-3 py-1.5 font-mono text-sm font-semibold ${isTimeLow ? "bg-red-50 text-red-600 animate-pulse border border-red-200" : "bg-slate-100 text-slate-800"}`}>
            <Clock size={16} className={isTimeLow ? "text-red-500" : "text-slate-500"} />
            <span>{formatTimer(secondsRemaining)}</span>
          </div>

          <button type="button" onClick={() => setIsTimerPaused(!isTimerPaused)} className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">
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
    </>
  );
}
