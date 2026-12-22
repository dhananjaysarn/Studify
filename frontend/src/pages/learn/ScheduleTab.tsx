import Card from "../../components/Card";
import DailyRoutine from "../../components/DailyRoutine";
import { type LearnPage } from "./useLearnPage";

export default function ScheduleTab({ pg }: { pg: LearnPage }) {
  const { timetable } = pg;
  return (
    <section>
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">TIMETABLE</p>
      <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Your daily routine</h2>
      <div className="mb-4">
        <DailyRoutine />
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {timetable.map((item) => (
          <Card key={item.id} className="p-5">
            <p className="text-xs font-semibold text-indigo-600">
              {item.day} · {item.time}
            </p>
            <h2 className="mt-2 font-semibold text-[var(--color-text)]">{item.subject}</h2>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              {item.room} · {item.faculty}
            </p>
          </Card>
        ))}
      </div>
    </section>
  );
}
