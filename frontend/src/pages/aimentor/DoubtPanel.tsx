import { HelpCircle, Sparkles } from "lucide-react";
import Card from "../../components/Card";
import { Button } from "../../components/ui";
import { type AIMentorPage } from "./useAIMentorPage";

export default function DoubtPanel({ pg }: { pg: AIMentorPage }) {
  const { setMode, doubtInput, setDoubtInput, handleDoubtSubmit } = pg;
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between border-b border-[var(--color-border-soft)] pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[var(--color-primary-soft)] p-2.5 text-indigo-600">
            <HelpCircle size={22} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-text)]">Academic Doubt Solver</h2>
            <p className="text-xs text-[var(--color-text-secondary)]">Enter any complex formula, theorem, or computer science concept for an exam-ready breakdown.</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setMode("chat")}>
          Back to Chat
        </Button>
      </div>

      <form onSubmit={handleDoubtSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="doubt-query" className="mb-2 block text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
            What is your doubt?
          </label>
          <textarea
            id="doubt-query"
            value={doubtInput}
            onChange={(e) => setDoubtInput(e.target.value)}
            placeholder="e.g. What is deadlock in Operating Systems? What are the 4 necessary conditions?"
            rows={4}
            className="w-full rounded-xl border border-[var(--color-border)] p-3.5 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="text-xs text-[var(--color-text-muted)] self-center">Popular doubts:</span>
            <button
              type="button"
              onClick={() => setDoubtInput("What is deadlock in Operating Systems?")}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-soft)] hover:text-indigo-700"
            >
              OS Deadlock
            </button>
            <button
              type="button"
              onClick={() => setDoubtInput("Explain normalization in DBMS with 1NF, 2NF, 3NF, BCNF")}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-soft)] hover:text-indigo-700"
            >
              DBMS Normalization
            </button>
            <button
              type="button"
              onClick={() => setDoubtInput("How does Docker containerization differ from Virtual Machines?")}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-soft)] hover:text-indigo-700"
            >
              Docker vs VMs
            </button>
          </div>

          <Button type="submit" disabled={!doubtInput.trim()}>
            Solve Doubt with AI <Sparkles size={15} />
          </Button>
        </div>
      </form>
    </Card>
  );
}
