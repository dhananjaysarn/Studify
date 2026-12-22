import { BrainCircuit, HelpCircle, Trash2 } from "lucide-react";
import Card from "../../components/Card";
import { Button } from "../../components/ui";
import { quickActions } from "./useAIMentorPage";
import { type AIMentorPage } from "./useAIMentorPage";

export default function AIMentorSidebar({ pg }: { pg: AIMentorPage }) {
  const { clearAiConversation, setMode, setDoubtInput, send } = pg;
  return (
    <>
      {/* Left Sidebar: Context & Actions */}
      <div className="space-y-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-[var(--color-primary-soft)] p-2.5 text-indigo-600">
                <BrainCircuit size={20} />
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">ACADEMIC BRAIN</p>
                <h2 className="text-sm font-semibold text-[var(--color-text)]">Studify AI Brain</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={clearAiConversation}
              className="rounded-lg p-1.5 text-[var(--color-text-muted)] hover:bg-slate-100 hover:text-[var(--color-text-secondary)]"
              title="Clear conversation"
              aria-label="Clear conversation"
            >
              <Trash2 size={16} />
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-indigo-100 bg-[var(--color-primary-soft)]/60 p-3">
            <p className="text-xs font-semibold text-indigo-900">Active Academic Context</p>
            <ul className="mt-1.5 space-y-1 text-xs text-indigo-700">
              <li>
                • Subject: <strong>Database Systems</strong> & <strong>OS</strong>
              </li>
              <li>
                • Next Exam: <strong>OS Mid-term (Sep 8)</strong>
              </li>
              <li>
                • Skill Goal: <strong>Full-Stack Developer</strong>
              </li>
              <li>
                • Top Gap: <strong>Docker (32%)</strong>
              </li>
            </ul>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-[11px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">Quick Study Actions</p>
            <div className="flex flex-wrap gap-1.5">
              {quickActions.map((qa) => (
                <button
                  key={qa.label}
                  type="button"
                  onClick={() => {
                    setMode("chat");
                    send(qa.prompt);
                  }}
                  className="rounded-lg border border-[var(--color-border)] bg-slate-50/80 px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition hover:border-indigo-200 hover:bg-[var(--color-primary-soft)] hover:text-indigo-700"
                >
                  {qa.label}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Dedicated Doubt Solver Trigger Card */}
        <Card className="border-indigo-100 bg-gradient-to-br from-indigo-50/70 to-white p-5">
          <div className="flex items-center gap-2 text-indigo-700">
            <HelpCircle size={18} />
            <h3 className="text-sm font-semibold">Stuck on a concept?</h3>
          </div>
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">Get a step-by-step simple explanation, real-world analogy, and exam answers.</p>
          <Button
            size="sm"
            className="mt-3 w-full"
            onClick={() => {
              setMode("doubt");
              setDoubtInput("What is deadlock in Operating Systems?");
            }}
          >
            Open Doubt Solver
          </Button>
        </Card>
      </div>
    </>
  );
}
