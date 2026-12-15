import ThemedSelect from "./ui/ThemedSelect";
import { Flame, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import Card from "./Card";
import { Button } from "./ui";
import { useAppContext } from "../context/AppContext";
import { runAiTask } from "../services/aiTools";
import { useStudyProfile } from "../store/studyProfile";

const LOG = "studify_focus_log";
const inp = "w-full rounded-lg border border-[var(--color-border)] bg-transparent px-2.5 py-1.5 text-sm";
const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
type FocusLog = Record<string, number>;

const readLog = (): FocusLog => { try { return JSON.parse(localStorage.getItem(LOG) ?? "{}"); } catch { return {}; } };
/** Called by the Grow timer when a session ends. */
export function logFocusMinutes(minutes: number) {
  const log = readLog(); log[dayKey()] = (log[dayKey()] ?? 0) + minutes;
  try { localStorage.setItem(LOG, JSON.stringify(log)); } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event("studify:focus"));
}

function FocusStats() {
  const [log, setLog] = useState<FocusLog>(readLog);
  const [manual, setManual] = useState("");
  useEffect(() => { const f = () => setLog(readLog()); window.addEventListener("studify:focus", f); return () => window.removeEventListener("studify:focus", f); }, []);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return { k: dayKey(d), label: d.toLocaleDateString(undefined, { weekday: "short" }) }; });
  const max = Math.max(30, ...days.map((d) => log[d.k] ?? 0));
  let streak = 0;
  for (let i = 0; i < 365; i++) { const d = new Date(); d.setDate(d.getDate() - i); if ((log[dayKey(d)] ?? 0) > 0) streak++; else if (i > 0) break; else continue; }
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div><p className="text-xs text-[var(--color-text-muted)]">FOCUS LOG</p><h2 className="font-semibold">This week's study time</h2></div>
        <span className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700"><Flame size={13} />{streak}-day streak</span>
      </div>
      <div className="mt-4 flex h-28 items-end gap-2">
        {days.map((d) => (
          <div key={d.k} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-[10px] opacity-60">{log[d.k] ?? 0}m</span>
            <div className="w-full rounded-t-md bg-[var(--color-primary)]" style={{ height: `${Math.max(4, ((log[d.k] ?? 0) / max) * 80)}px`, opacity: log[d.k] ? 1 : 0.2 }} />
            <span className="text-[10px]">{d.label}</span>
          </div>))}
      </div>
      <div className="mt-4 flex gap-2">
        <input className={inp} inputMode="numeric" placeholder="Studied offline? Add minutes" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, "").slice(0, 3))} />
        <Button onClick={() => { const m = Number(manual); if (m > 0) { logFocusMinutes(m); setManual(""); } }}>Log</Button>
      </div>
    </Card>
  );
}

function QuickSkill() {
  const { addSkill, showToast } = useAppContext();
  const [f, setF] = useState({ name: "", level: "Beginner", progress: 20, target: 80 });

  async function saveSkill() {
    const name = f.name.trim();
    if (!name) return;
    if (await addSkill({ name, category: "Technical", level: f.level, progress: f.progress, target: f.target })) {
      setF({ ...f, name: "" });
      showToast("Skill added");
    }
  }

  return (
    <Card className="p-5">
      <p className="text-xs text-[var(--color-text-muted)]">SKILL OS</p>
      <h2 className="font-semibold">Add a skill to track</h2>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <input className={`${inp} col-span-2`} placeholder="e.g. Docker, SQL, Public speaking" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <ThemedSelect className={inp} value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}>{["Beginner", "Intermediate", "Advanced"].map((l) => <option key={l}>{l}</option>)}</ThemedSelect>
        <label className="text-xs">Now {f.progress}%<input type="range" className="w-full" value={f.progress} onChange={(e) => setF({ ...f, progress: Number(e.target.value) })} /></label>
        <label className="col-span-2 text-xs">Target {f.target}%<input type="range" className="w-full" value={f.target} onChange={(e) => setF({ ...f, target: Number(e.target.value) })} /></label>
      </div>
      <Button className="mt-3" onClick={() => void saveSkill()}>Save skill</Button>
    </Card>
  );
}

function GoalCoach() {
  const { goals } = useAppContext();
  const { profile } = useStudyProfile();
  const [pick, setPick] = useState("");
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [out, setOut] = useState<{ answer?: string; bullets?: string[] } | null>(null);
  const goal = goals.find((g) => g.id === pick) ?? goals[0];
  const topic = goal?.title ?? text;

  async function go() {
    const t = (text.trim() || topic || "").trim();
    if (!t) return;
    setState("loading"); setOut(null);
    try {
      const r = await runAiTask<{ answer?: string; bullets?: string[] }>("assist", { question: `Break this goal into a realistic week-by-week plan with small daily actions: ${t}` }, profile, { format: "steps", page: "grow" });
      setOut(r); setState("idle");
    } catch { setState("error"); }
  }
  return (
    <Card className="p-5">
      <p className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]"><Sparkles size={12} />AI GOAL COACH</p>
      <h2 className="font-semibold">Turn any goal into a plan</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <ThemedSelect className={inp} value={pick} onChange={(e) => { setPick(e.target.value); setText(""); }}>
          {goals.length === 0 && <option value="">No goals yet</option>}
          {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
        </ThemedSelect>
        <input className={inp} placeholder="…or type a new goal" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <Button className="mt-3" onClick={go}>{state === "loading" ? "Thinking…" : "Make my plan"}</Button>
      {state === "error" && <p role="alert" className="mt-2 text-xs text-red-500">The AI couldn't answer. Check backend/.env (a free Gemini key helps) and try again.</p>}
      {out && (
        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto rounded-xl border p-3 text-sm">
          {out.answer && <p className="whitespace-pre-wrap">{out.answer}</p>}
          {out.bullets && out.bullets.length > 0 && <ul className="ml-4 list-disc space-y-1 text-xs">{out.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>}
        </div>)}
    </Card>
  );
}

export default function GrowTools() {
  return (
    <section className="grid gap-5 lg:grid-cols-3">
      <FocusStats />
      <QuickSkill />
      <GoalCoach />
    </section>
  );
}
