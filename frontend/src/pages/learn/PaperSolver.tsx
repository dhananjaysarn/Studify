import PaperHeader from "./paper/PaperHeader";
import PaperResult from "./paper/PaperResult";
import PaperSubmitModal from "./paper/PaperSubmitModal";
import PaperWorkspace from "./paper/PaperWorkspace";
import { usePaperSolver, type PaperSolverProps } from "./paper/usePaperSolver";

/** Mock-exam solver: the live exam workspace, then the result and mistake analysis once it is submitted. */
export default function PaperSolver(props: PaperSolverProps) {
  const pg = usePaperSolver(props);
  if (pg.completedAttempt) return <PaperResult pg={pg} />;
  return (
    <div className="space-y-4">
      <PaperHeader pg={pg} />
      <PaperWorkspace pg={pg} />
      <PaperSubmitModal pg={pg} />
    </div>
  );
}
