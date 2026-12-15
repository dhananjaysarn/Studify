import ThemedSelect from "./ui/ThemedSelect";
import { Flame, Heart, Leaf, Moon, Sun, Zap, Briefcase, BookOpen, TrendingUp, Smile, Clock } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";

type Habit = { id: number; name: string; kind: string; target_per_week: number; streak: number; done_today: boolean; week_count: number };
type Expense = { id: number; amount: string; category: string; note: string; date: string };
type Wellness = { id: number; date: string; mood: number; stress: number; sleep_hours: string | null; journal: string };
type Summary = { total: string; by_category: { category: string; total: string }[] };
const today = () => new Date().toISOString().slice(0, 10);
const inp = "rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";

const KIND_ICON: Record<string, { icon: React.ElementType; color: string }> = {
  habit: { icon: Flame, color: "text-amber-600" },
  wellness: { icon: Heart, color: "text-emerald-600" },
  fitness: { icon: Zap, color: "text-indigo-600" },
};

const MOOD_LABEL: Record<number, string> = { 1: "Low", 2: "Tired", 3: "OK", 4: "Good", 5: "Great" };
const MOOD_COLOR: Record<number, string> = { 1: "text-red-500", 2: "text-amber-500", 3: "text-slate-500", 4: "text-emerald-500", 5: "text-blue-500" };

const list = <T,>(d: unknown): T[] => (Array.isArray(d) ? d : ((d as { results?: T[] })?.results ?? []));

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  return (
    <div className="rounded-xl border p-3 text-center">
      <div className={`flex justify-center gap-1 mb-1 ${color}`}><Icon size={14} /></div>
      <p className="text-xs font-semibold text-[var(--color-text)]">{value}</p>
      <p className="text-[10px] opacity-70">{label}</p>
    </div>
  );
}

export default function LifeCare() {
  const [tab, setTab] = useState<"habits" | "expenses" | "wellness">("habits");
  const [habits, setHabits] = useState<Habit[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [well, setWell] = useState<Wellness[]>([]);
  const [msg, setMsg] = useState("");
  const [h, setH] = useState({ name: "", kind: "habit", target: 7 });
  const [e, setE] = useState({ amount: "", category: "Food", note: "" });
  const [w, setW] = useState({ mood: 3, stress: 3, sleep: "", journal: "" });

  const load = useCallback(async () => {
    if (!api.isConfigured) return;
    try {
      const [a, b, c, d] = await Promise.all([api.get("/life/habits/"), api.get("/life/expenses/"), api.get<Summary>("/life/expenses/summary/"), api.get("/life/wellness/")]);
      setHabits(list<Habit>(a)); setExpenses(list<Expense>(b)); setSummary(c); setWell(list<Wellness>(d));
    } catch { setMsg("Couldn't load your data."); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (!api.isConfigured) return <section className="rounded-2xl border p-4 text-sm">Connect the backend (<code>VITE_API_URL</code>) to save habits, expenses, and wellness.</section>;

  async function run(fn: () => Promise<unknown>, ok = "") { setMsg(""); try { await fn(); if (ok) setMsg(ok); await load(); } catch (err) { setMsg(err instanceof Error ? err.message : "Something went wrong."); } }

  const todayEntry = well.find((x) => x.date === today());
  const weekAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const weekly = well.filter((x) => x.date >= weekAgo);
  const avgMood = weekly.length ? Math.round(weekly.reduce((s, x) => s + x.mood, 0) / weekly.length) : 0;
  const avgStress = weekly.length ? Math.round(weekly.reduce((s, x) => s + x.stress, 0) / weekly.length) : 0;
  const totalStreak = habits.reduce((s, x) => s + x.streak, 0);
  const weeklyDone = habits.filter((x) => x.done_today).length;

  const tabLabel: Record<string, { label: string; icon: React.ElementType }> = {
    habits: { label: "Habits", icon: Flame },
    expenses: { label: "Expenses", icon: Briefcase },
    wellness: { label: "Wellness", icon: Heart },
  };

  return (
    <section className="rounded-2xl border border-[var(--color-border)] p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-base font-semibold">Life & Care</h2>
          <p className="text-[10px] opacity-70">Balance study with rest, movement, and mindful spending.</p>
        </div>
        <div className="rounded-lg border p-2 text-xs text-center">
          <p className="font-semibold text-[var(--color-text)]">{totalStreak}</p>
          <p className="text-[9px] opacity-70">total streak</p>
        </div>
      </div>

      <div className="mt-2 flex gap-2">
        {(["habits", "expenses", "wellness"] as const).map((t) => {
          const L = tabLabel[t];
          return (
            <button key={t} onClick={() => setTab(t)} className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs ${tab === t ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]" : "text-[var(--color-text-secondary)]"}`}>
              <L.icon size={12} /> {L.label}
            </button>
          );
        })}
      </div>

      {msg && <p className="mt-2 text-xs rounded-lg p-2 border">{msg}</p>}

      {tab === "habits" && <div className="mt-3 space-y-2">
        <div className="flex flex-wrap gap-2">
          <input className={`${inp} flex-1`} placeholder="New habit, e.g. Read 20 min" value={h.name} onChange={(x) => setH({ ...h, name: x.target.value })} />
          <ThemedSelect className={inp} value={h.kind} onChange={(x) => setH({ ...h, kind: x.target.value })}><option value="habit">Habit</option><option value="wellness">Healthy habit</option><option value="fitness">Fitness goal</option></ThemedSelect>
          <button className="rounded-lg bg-[var(--color-primary)] px-3 text-sm text-white" onClick={() => h.name.trim() && run(() => api.post("/life/habits/", { name: h.name, kind: h.kind, target_per_week: h.target }).then(() => setH({ ...h, name: "" })))}>Add</button>
        </div>
        <div className="mt-2 grid gap-2">
          {habits.length === 0 && <p className="text-sm opacity-70 text-center">No habits yet. Add your first one above.</p>}
          {habits.map((x) => {
            const K = KIND_ICON[x.kind] ?? KIND_ICON.habit;
            const pct = x.target_per_week > 0 ? Math.min(100, Math.round((x.week_count / x.target_per_week) * 100)) : 0;
            return (
              <div key={x.id} className="rounded-xl border p-3">
                <div className="flex items-center gap-2">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full border ${K.color} bg-[${K.color}]/10`}><K.icon size={14} /></div>
                  <div className="flex-1">
                    <p className="flex items-baseline gap-1"><span className="font-medium">{x.name}</span> <span className="text-xs opacity-60">{x.kind}</span></p>
                    <p className="text-[10px] opacity-70">{x.streak}-day streak · {x.week_count}/{x.target_per_week} this week</p>
                  </div>
                  <label className="cursor-pointer"><input type="checkbox" checked={x.done_today} onChange={() => run(() => api.post(`/life/habits/${x.id}/checkin/`, {}))} className="rounded border-[var(--color-border)]" aria-label={`Done today: ${x.name}`} /><span className={`ml-1 text-xs font-medium ${x.done_today ? "text-emerald-600" : "text-[var(--color-text-secondary)]"}`}>{x.done_today ? "Done" : "Today"}</span></label>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--color-surface-soft)] overflow-hidden"><div className={`h-full bg-[${K.color}]`} style={{ width: `${pct}%` }} /></div>
                <p className="text-[10px] text-right mt-0.5 opacity-70">{pct}% of weekly goal</p>
                <button className="mt-2 text-xs text-red-500" onClick={() => run(() => api.delete(`/life/habits/${x.id}/`))}>Delete habit</button>
              </div>
            );
          })}
        </div>
      </div>}

      {tab === "expenses" && <div className="mt-3 space-y-2">
        <div className="flex flex-wrap gap-2">
          <input className={`${inp} w-28`} type="number" min="0" step="0.01" placeholder="Amount" value={e.amount} onChange={(x) => setE({ ...e, amount: x.target.value })} />
          <ThemedSelect className={inp} value={e.category} onChange={(x) => setE({ ...e, category: x.target.value })}>{["Food", "Travel", "Books", "Fees", "Fun", "Other"].map((c) => <option key={c}>{c}</option>)}</ThemedSelect>
          <input className={`${inp} flex-1`} placeholder="Note (optional)" value={e.note} onChange={(x) => setE({ ...e, note: x.target.value })} />
          <button className="rounded-lg bg-[var(--color-primary)] px-3 text-sm text-white" onClick={() => run(() => api.post("/life/expenses/", { ...e, date: today() }).then(() => setE({ ...e, amount: "", note: "" })))}>Add</button>
        </div>
        <div className="mt-2 grid gap-2">
          <div className="rounded-lg border p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[.1em] text-[var(--color-text-secondary)] mb-2">This month</p>
            <StatCard icon={TrendingUp} label="Total spent" value={summary?.total ?? "—"} color="text-[var(--color-primary)]" />
            {(() => { const s = summary; if (!s?.by_category.length) return null; return (
              <div className="mt-2 space-y-1">
                {s.by_category.map((c) => {
                  const total = Number(c.total);
                  const grandTotal = Number(s.total);
                  const pct = grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0;
                  return (
                    <div key={c.category} className="flex items-baseline gap-2">
                      <span className="text-[10px]">{c.category}</span>
                      <div className="flex-1 h-1 w-full rounded-full bg-[var(--color-surface-soft)]"><div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${pct}%` }} /></div>
                      <span className="text-[10px] font-medium">{c.total} ({pct}%)</span>
                    </div>
                  );
                })}
              </div>
            )})()}
          </div>
          <div className="grid gap-1">
            {expenses.slice(0, 8).map((x) => <div key={x.id} className="flex justify-between rounded-lg border px-3 py-2 text-sm"><span>{x.date} · {x.category}{x.note ? ` · ${x.note}` : ""}</span><span>{x.amount} <button className="ml-2 text-xs text-red-500" onClick={() => run(() => api.delete(`/life/expenses/${x.id}/`))}>×</button></span></div>)}
            {expenses.length === 0 && <p className="text-sm opacity-70 text-center">No expenses yet.</p>}
          </div>
        </div>
      </div>}

      {tab === "wellness" && <div className="mt-3 space-y-2 text-sm">
        <div className="rounded-xl border p-3">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[.1em] text-[var(--color-text-secondary)] mb-1">Today's check-in</p>
              <p className={`text-lg font-semibold ${MOOD_COLOR[avgMood ?? w.mood]}`}>{MOOD_LABEL[w.mood]} ({w.mood}/5)</p>
            </div>
            <div className={`flex h-8 w-8 items-center justify-center rounded-full border ${MOOD_COLOR[avgMood ?? w.mood]}`}><Sun size={16} /></div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border p-2"><p className="text-[10px] opacity-70">Mood</p><p className="text-sm font-semibold">{w.mood}/5</p></div>
            <div className="rounded-lg border p-2"><p className="text-[10px] opacity-70">Stress</p><p className="text-sm font-semibold">{w.stress}/5</p></div>
            <div className="rounded-lg border p-2"><p className="text-[10px] opacity-70">Sleep</p><p className="text-sm font-semibold">{w.sleep ? `${w.sleep}h` : "—"}</p></div>
          </div>
        </div>

        <div className="mt-3">
          {todayEntry ? <p className="text-xs opacity-70">Today's check-in is saved. Come back tomorrow.</p> : (
            <>
              <label className="block text-xs mb-1">How are you feeling?</label>
              <div className="flex gap-2 mb-3">
                {[1, 2, 3, 4, 5].map((m) => (
                  <button key={m} type="button" onClick={() => setW({ ...w, mood: m })} className={`rounded-lg border px-2 py-2 text-xs font-medium capitalize ${w.mood === m ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]" : `border-[var(--color-border)] ${MOOD_COLOR[m]}`}`}>{MOOD_LABEL[m]}</button>
                ))}
              </div>
              <div className="grid gap-2">
                <div className="flex items-center gap-2"><label className="text-xs">Stress</label><input type="range" min={1} max={5} className="flex-1" value={w.stress} onChange={(x) => setW({ ...w, stress: Number(x.target.value) })} /><span className="text-[10px]">{w.stress}/5</span></div>
                <div className="flex items-center gap-2"><label className="text-xs">Sleep (hours)</label><input className={`${inp} flex-1`} type="number" min={0} max="24" step="0.5" value={w.sleep} onChange={(x) => setW({ ...w, sleep: x.target.value })} /></div>
                <textarea className={`${inp} w-full`} rows={2} placeholder="Journal (optional)" value={w.journal} onChange={(x) => setW({ ...w, journal: x.target.value })} />
                <button className="rounded-lg bg-[var(--color-primary)] px-4 py-1.5 text-white" onClick={() => run(() => api.post("/life/wellness/", { date: today(), mood: w.mood, stress: w.stress, sleep_hours: w.sleep || null, journal: w.journal }), "Saved.")}>Save check-in</button>
              </div>
            </>
          )}
          {w.stress >= 4 && !todayEntry && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs">High stress is common during exams. Take a 5-minute break, drink water, and talk to someone you trust. If you feel overwhelmed, reach out to your college counsellor or a local helpline.</p>}
        </div>

        <div className="mt-3 rounded-lg border p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[.1em] text-[var(--color-text-secondary)] mb-2">This week</p>
          <div className="flex items-end gap-1 h-20">
            {weekly.map((x) => (
              <div key={x.id} className="flex flex-col items-center gap-1">
                <div className={`w-4 rounded-t-md ${MOOD_COLOR[x.mood]}`} style={{ height: `${(x.mood / 5) * 100}%` }} />
                <span className="text-[9px]">{x.date.slice(5)}</span>
              </div>
            ))}
            {weekly.length < 7 && Array.from({ length: 7 - weekly.length }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-1"><div className="w-4 h-4 rounded-t-md opacity-10" /></div>
            ))}
          </div>
          <p className="text-[10px] text-right mt-1 opacity-70">Mood trend · avg {avgMood}/5</p>
        </div>

        <div className="mt-3 rounded-lg border p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[.1em] text-[var(--color-text-secondary)] mb-2">Recent check-ins</p>
          {well.slice(0, 7).map((x) => <p key={x.id} className="text-[10px] opacity-80">{x.date}: mood {x.mood}/5 · stress {x.stress}/5{x.sleep_hours ? ` · ${x.sleep_hours}h sleep` : ""}</p>)}
        </div>
      </div>}
    </section>
  );
}
