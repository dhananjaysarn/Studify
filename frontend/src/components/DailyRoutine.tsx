import { Link } from "react-router-dom";
import { buildRoutine } from "../utils/routine";
import { useStudyProfile } from "../store/studyProfile";

const tone = { study: "bg-indigo-50 border-indigo-200", college: "bg-slate-100", rest: "bg-emerald-50", personal: "bg-amber-50" };

export default function DailyRoutine() {
  const { profile } = useStudyProfile();
  const s = profile.schedule;
  if (!s.subjects.trim()) return (
    <div className="rounded-2xl border p-5 text-sm">Add your subjects and timings in <Link to="/profile" className="underline">Profile → My schedule</Link> and your daily routine will appear here.</div>);
  const days = s.examDate ? Math.ceil((new Date(s.examDate).getTime() - Date.now()) / 86400000) : null;
  const today = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date().getDay()];
  const off = s.freeDays.includes(today);
  return (
    <div className="space-y-2">
      <p className="text-sm">{days !== null && days >= 0 ? `${days} days to your exam. ` : ""}{off ? "Today is your off day: lighter revision recommended." : "Your routine for today:"}</p>
      {buildRoutine(off ? { ...s, collegeStart: s.wake, collegeEnd: s.wake, studyHours: Math.max(1, s.studyHours / 2) } : s).map((b, i) => (
        <div key={i} className={`flex justify-between rounded-xl border px-3 py-2 text-sm ${tone[b.kind]}`}><span>{b.label}</span><span className="tabular-nums opacity-70">{b.start}–{b.end}</span></div>))}
    </div>
  );
}
