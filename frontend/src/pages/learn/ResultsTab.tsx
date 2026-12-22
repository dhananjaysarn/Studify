import Card from "../../components/Card";
import PracticeHistory from "../../components/PracticeHistory";
import ResultsTips from "../../components/ResultsTips";
import { type LearnPage } from "./useLearnPage";

export default function ResultsTab({ pg }: { pg: LearnPage }) {
  const { results, average } = pg;
  return (
    <section className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
      <Card className="p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">SEMESTER RESULTS</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Academic performance</h2>
        {results.map((item) => (
          <div key={item.id} className="flex justify-between py-3 text-sm border-b border-[var(--color-border-soft)] last:border-0">
            <span className="font-medium text-[var(--color-text-secondary)]">{item.subject}</span>
            <span>
              {item.marks}% · <strong className="text-emerald-600">{item.grade}</strong> · Sem {item.semester}
            </span>
          </div>
        ))}
        <p className="mt-4 text-sm text-[var(--color-text-secondary)]">
          Average: <strong>{average !== null ? `${average}%` : "–"}</strong>
        </p>
      </Card>
      <Card className="p-5">
        <p className="text-xs text-[var(--color-text-muted)]">PERFORMANCE INSIGHT</p>
        <h2 className="mt-1 font-semibold text-[var(--color-text)]">Strongest: Database Systems (84%)</h2>
        <p className="mt-3 text-sm leading-5 text-[var(--color-text-secondary)]">Weakest: Software Testing (72%). Give OS two extra sessions before the Sep 8 exam.</p>
      </Card>
      <ResultsTips results={results} />
      <PracticeHistory />
    </section>
  );
}
