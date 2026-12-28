import { useState } from "react";
import { useAppContext } from "../context/AppContext";
import { COURSES, guessCourse } from "../data/courseInterview";
import { runAiTask } from "../services/aiTools";
import { useStudyProfile } from "../store/studyProfile";

const LEVELS = ["Easy", "Medium", "Hard"];
const TONES = ["Friendly", "Professional", "Strict"];
const SECTORS = ["Private company", "Government / PSU", "Startup", "IT", "Manufacturing", "Healthcare / Pharma", "Banking / Finance", "Education"];
const field = "mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-2 text-sm";

export default function InterviewPractice() {
  const { career, student } = useAppContext();
  const { profile } = useStudyProfile();
  const [opt, setOpt] = useState(() => {
    const course = guessCourse(student.course || "");
    return { course, topic: Object.keys(COURSES[course].fields)[0], level: "Easy", tone: "Professional", sector: "Private company" };
  });
  const fields = COURSES[opt.course].fields;
  const [list, setList] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const start = () => { setList(fields[opt.topic][LEVELS.indexOf(opt.level)]); setAt(0); setNote(""); };

  async function more() {
    setBusy(true); setNote("");
    try {
      const role = career.role || student.targetRole || "fresher";
      const r = await runAiTask<{ answer?: string; bullets?: string[] }>("assist", { text: `You are a ${opt.tone.toLowerCase()} interviewer at a ${opt.sector}. Give 5 ${opt.level.toLowerCase()} interview questions for a ${opt.course} student on ${opt.topic} for a ${role}. Put only the questions in "bullets". No answers, no tips.` }, profile, { page: "career", page_data: {}, history: [], format: "short" });
      const found = (r.bullets?.length ? r.bullets : (r.answer ?? "").split("\n")).map((x) => x.replace(/^\s*[\d.)*-]+\s*/, "").trim()).filter((x) => x.includes("?") || x.length > 25);
      if (found.length) { setList(found); setAt(0); } else setNote("The AI sent no questions. Try again.");
    } catch (e) { setNote(e instanceof Error ? e.message : "The AI is busy. Try again."); }
    setBusy(false);
  }

  const select = (key: keyof typeof opt, label: string, values: string[]) => (
    <label className="text-xs font-semibold">{label}
      <select aria-label={label} className={field} value={opt[key]} onChange={(e) => { setOpt({ ...opt, [key]: e.target.value }); setList([]); }}>
        {values.map((v) => <option key={v}>{v}</option>)}
      </select>
    </label>
  );

  return (
    <section aria-label="Interview practice" className="studify-card space-y-4 p-5">
      <h2 className="text-lg font-semibold">Interview practice</h2>
      <div className="grid grid-cols-2 gap-2">
        <label className="col-span-2 text-xs font-semibold">Course
          <select aria-label="Course" className={field} value={opt.course} onChange={(e) => { setOpt({ ...opt, course: e.target.value, topic: Object.keys(COURSES[e.target.value].fields)[0] }); setList([]); }}>
            {Object.keys(COURSES).map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {select("topic", "Field", Object.keys(fields))}
        {select("level", "Difficulty", LEVELS)}
        {select("tone", "Tone", TONES)}
        {select("sector", "Sector", SECTORS)}
      </div>
      {!list.length ? (
        <button type="button" onClick={start} className="w-full rounded-lg bg-[var(--color-primary)] px-3 py-3 text-sm font-semibold text-white">Start interview</button>
      ) : (
        <div className="space-y-3">
          <p className="text-xs opacity-60">Question {at + 1} of {list.length}</p>
          <p className="text-lg font-semibold" aria-live="polite">{list[at]}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAt((at + 1) % list.length)} className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white">Next question</button>
            <button type="button" disabled={busy} onClick={more} className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm disabled:opacity-50">{busy ? "Writing…" : "New AI questions"}</button>
          </div>
          <p className="text-xs opacity-60">Tone and sector apply to the AI questions.</p>
        </div>
      )}
      {note && <p role="alert" className="text-xs text-red-600">{note}</p>}
    </section>
  );
}
