import { CheckCircle2, GraduationCap } from "lucide-react";
import Card from "../../components/Card";
import { Button } from "../../components/ui";
import { type AIMentorPage } from "./useAIMentorPage";

export default function StudyPlanPanel({ pg }: { pg: AIMentorPage }) {
  const { addGoal, showToast, setMode, activeStudyPlan, send } = pg;
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between border-b border-[var(--color-border-soft)] pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
            <GraduationCap size={22} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-text)]">Personalized Study Schedule</h2>
            <p className="text-xs text-[var(--color-text-secondary)]">Structured revision plan calibrated to your upcoming exam dates.</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setMode("chat")}>
          Close Plan
        </Button>
      </div>

      {activeStudyPlan && activeStudyPlan.length > 0 ? (
        <div className="mt-6 space-y-4">
          {activeStudyPlan.map((plan, index) => (
            <div key={plan.day} className="flex items-start gap-4 rounded-xl border border-[var(--color-border-soft)] bg-slate-50/70 p-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">{index + 1}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">{plan.day}</span>
                  <span className="rounded-md bg-[var(--color-surface)] px-2 py-0.5 text-xs font-medium text-[var(--color-text-secondary)] border border-[var(--color-border)]">{plan.time}</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--color-text)]">{plan.task}</p>
              </div>
            </div>
          ))}

          <div className="flex justify-end border-t border-[var(--color-border-soft)] pt-4">
            <Button
              onClick={async () => {
                const saved = await addGoal({
                  title: `Revise ${activeStudyPlan[0]?.task.slice(0, 30) ?? "Exam Topics"}`,
                  category: "academic",
                  timeframe: "This week",
                  progress: 0,
                  status: "in_progress",
                  priority: "high",
                });
                if (saved) showToast("Added study milestone to Grow Goals!");
              }}
            >
              <CheckCircle2 size={16} /> Save Plan as Goal
            </Button>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-[var(--color-text-secondary)]">No active study plan. Generate one with AI Tutor!</p>
          <Button
            className="mt-4"
            onClick={() => {
              send("Create a 3-day revision plan for my upcoming exams");
              setMode("chat");
            }}
          >
            Generate Revision Plan
          </Button>
        </div>
      )}
    </Card>
  );
}
