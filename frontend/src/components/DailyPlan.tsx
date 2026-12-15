import { useState } from "react";
import { api } from "../services/api";
import { runAiTask } from "../services/aiTools";
import { useAcademicData } from "../hooks/useAcademicData";
import { useAppContext } from "../context/AppContext";
import { useStudyProfile } from "../store/studyProfile";

const key = () => `studify_daily_plan_${new Date().toISOString().slice(0, 10)}`;

/** One AI plan per day from the student's real deadlines, exams, attendance and goals. Cached so it costs one request a day. */
export default function DailyPlan() {
  const { profile } = useStudyProfile();
  const { assignments, goals, skills } = useAppContext();
  const { exams, attendanceRecords, subjects } = useAcademicData();
  const [plan, setPlan] = useState<{ answer?: string; bullets?: string[] } | null>(() => { try { return JSON.parse(localStorage.getItem(key()) ?? "null"); } catch { return null; } });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!api.isConfigured) return null;

  async function make() {
    setBusy(true); setErr("");
    try {
      const data = { assignments: assignments.filter((a) => a.status !== "completed").slice(0, 8).map((a) => ({ t: a.title, due: a.deadline })), exams: exams.slice(0, 5).map((e) => ({ s: e.subject, d: e.date })),
        lowAttendance: attendanceRecords.filter((a) => a.warning).map((a) => a.subject), goals: goals.slice(0, 5).map((g) => ({ t: g.title, p: g.progress })), skills: skills.slice(0, 8).map((s) => ({ n: s.name, p: s.progress })), subjects: subjects.map((s) => s.name) };
      const r = await runAiTask<{ answer?: string; bullets?: string[] }>("assist", { text: "Make my plan for today: the 4-6 most important things in priority order with rough time blocks. Use only the data given; if it's thin, say what to add." }, profile, { page: "dashboard", page_data: data, history: [], format: "steps" });
      setPlan(r); localStorage.setItem(key(), JSON.stringify(r));
    } catch (e) { setErr(e instanceof Error ? e.message : "Couldn't reach the AI."); }
    setBusy(false);
  }
  return (
    <section className="rounded-2xl border border-[var(--color-border)] p-4">
      <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold">Today's plan</p><p className="text-xs opacity-70">Built from your deadlines, exams, attendance and goals.</p></div>
        <button disabled={busy} onClick={make} className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs text-white">{busy ? "Planning…" : plan ? "Refresh" : "Plan my day"}</button></div>
      {err && <p role="alert" className="mt-2 text-xs text-red-500">{err}</p>}
      {plan && <div className="mt-3 text-sm"><p className="whitespace-pre-wrap">{plan.answer}</p>{plan.bullets?.length ? <ul className="ml-4 mt-2 list-disc space-y-1">{plan.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul> : null}</div>}
    </section>
  );
}
