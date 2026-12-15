import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";
import AttendanceSheets from "./AttendanceSheets";
import { classOf, neededInFinal, overallPercent, sgpa, type Subject } from "../utils/marks";

type Att = { id: number; name: string; attended: number; total: number; target_percent: number; percentage: number; can_skip: number; must_attend: number | null; status: string };
const inp = "rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";
const num = (v: string) => (v === "" ? 0 : Math.max(0, Number(v)));
const barColor: Record<string, string> = { safe: "#22c55e", borderline: "#f59e0b", short: "#ef4444", no_data: "#94a3b8" };

export default function StudentToolkit() {
  const [tab, setTab] = useState<"attendance" | "marks">("attendance");
  return (
    <section className="space-y-4">
      <div className="flex gap-2">{([["attendance", "Attendance & bunk calculator"], ["marks", "Marks & targets"]] as const).map(([id, l]) => (
        <button key={id} onClick={() => setTab(id)} className={`rounded-full border px-4 py-1.5 text-sm ${tab === id ? "bg-[var(--color-primary)] text-white" : ""}`}>{l}</button>))}</div>
      {tab === "attendance" ? <Attendance /> : <Marks />}
    </section>
  );
}

function Attendance() {
  const [rows, setRows] = useState<Att[]>([]);
  const [f, setF] = useState({ name: "", attended: "", total: "", target: "75" });
  const [msg, setMsg] = useState("");
  const [last, setLast] = useState<Record<number, boolean>>({});
  const [plan, setPlan] = useState<Record<number, string>>({});
  const load = useCallback(() => api.get<Att[] | { results: Att[] }>("/toolkit/attendance/").then((d) => setRows(Array.isArray(d) ? d : (d?.results ?? []))).catch(() => setMsg("Couldn't load. Is the backend connected?")), []);
  useEffect(() => { if (api.isConfigured) void load(); }, [load]);
  if (!api.isConfigured) return <p className="rounded-xl border p-4 text-sm">Attendance is saved to your account. Connect the backend (set <code>VITE_API_URL</code>) to use it.</p>;

  const act = (fn: Promise<unknown>) => fn.then(load).catch((e) => setMsg(e instanceof Error ? e.message : "Something went wrong."));
  const add = () => {
    setMsg("");
    void act(api.post("/toolkit/attendance/", { name: f.name, attended: num(f.attended), total: num(f.total), target_percent: num(f.target) || 75 }).then(() => setF({ ...f, name: "", attended: "", total: "" })));
  };
  const overallAtt = rows.reduce((t, r) => t + r.attended, 0), overallTot = rows.reduce((t, r) => t + r.total, 0);

  return (
    <div className="space-y-3">
      <p className="text-xs opacity-70">Most colleges need 75% attendance. Add each subject with what you have attended so far. Tap Present or Absent after each lecture and Studify tells you exactly how many you can still miss.</p>
      <div className="grid gap-2 rounded-xl border p-3 sm:grid-cols-5">
        <input className={`${inp} sm:col-span-2`} placeholder="Subject" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className={inp} inputMode="numeric" placeholder="Attended" value={f.attended} onChange={(e) => setF({ ...f, attended: e.target.value.replace(/\D/g, "") })} />
        <input className={inp} inputMode="numeric" placeholder="Total held" value={f.total} onChange={(e) => setF({ ...f, total: e.target.value.replace(/\D/g, "") })} />
        <button className="rounded-lg bg-[var(--color-primary)] text-sm text-white" onClick={add}>Add</button>
        <label className="text-xs sm:col-span-5">Required attendance: {f.target}%<input type="range" min={50} max={100} className="w-full" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></label>
      </div>
      <AttendanceSheets onImported={() => void load()} />
      {msg && <p role="alert" className="text-xs text-red-500">{msg}</p>}
      {rows.length > 0 && <p className="text-sm font-medium">Overall: {overallTot ? Math.round((overallAtt * 1000) / overallTot) / 10 : 0}% ({overallAtt}/{overallTot})</p>}
      {rows.length === 0 && <p className="text-sm opacity-70">No subjects yet.</p>}
      {rows.map((r) => {
        const planN = num(plan[r.id] ?? "");
        const projected = r.total + planN ? Math.round((r.attended * 1000) / (r.total + planN)) / 10 : 0;
        return (
          <div key={r.id} className="rounded-xl border p-3 text-sm">
            <div className="flex items-center justify-between"><p className="font-medium">{r.name}</p><p className="font-semibold" style={{ color: barColor[r.status] }}>{r.percentage}%</p></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--color-border)]"><div className="h-full rounded-full" style={{ width: `${Math.min(100, r.percentage)}%`, background: barColor[r.status] }} /></div>
            <p className="mt-2">{r.status === "no_data" ? "Record your first lecture below."
              : r.must_attend === 0 ? <>✅ You can miss up to <strong>{r.can_skip}</strong> more lecture{r.can_skip === 1 ? "" : "s"} and stay at {r.target_percent}%.</>
              : r.must_attend === null ? "⚠️ Below target. Reaching 100% isn't possible anymore."
              : <>⚠️ Attend the next <strong>{r.must_attend}</strong> lecture{r.must_attend === 1 ? "" : "s"} in a row to reach {r.target_percent}%.</>}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <button className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white" onClick={() => { setLast({ ...last, [r.id]: true }); void act(api.post(`/toolkit/attendance/${r.id}/mark/`, { present: true })); }}>Present</button>
              <button className="rounded-lg bg-red-500 px-3 py-1.5 text-white" onClick={() => { setLast({ ...last, [r.id]: false }); void act(api.post(`/toolkit/attendance/${r.id}/mark/`, { present: false })); }}>Absent</button>
              {r.id in last && <button className="underline" onClick={() => { void act(api.post(`/toolkit/attendance/${r.id}/undo/`, { present: last[r.id] })); setLast(({ [r.id]: _, ...rest }) => rest); }}>Undo last</button>}
              <label className="ml-auto flex items-center gap-1">If I miss <input className={`${inp} w-14 py-1`} inputMode="numeric" value={plan[r.id] ?? ""} onChange={(e) => setPlan({ ...plan, [r.id]: e.target.value.replace(/\D/g, "") })} /> more → <strong>{planN ? `${projected}%` : "…"}</strong></label>
              <button className="text-red-500" onClick={() => { if (confirm(`Delete ${r.name}?`)) void act(api.delete(`/toolkit/attendance/${r.id}/`)); }}>Delete</button>
            </div>
          </div>);
      })}
    </div>
  );
}

function Marks() {
  const [subs, setSubs] = useState<{ name: string; obtained: string; max: string }[]>([{ name: "", obtained: "", max: "100" }]);
  const parsed: Subject[] = subs.filter((s) => s.max).map((s) => ({ name: s.name, obtained: Math.min(num(s.obtained), num(s.max)), max: num(s.max) }));
  const pct = overallPercent(parsed);
  const [t, setT] = useState({ got: "", outOf: "", finalMax: "", target: "60" });
  const need = t.outOf && t.finalMax ? neededInFinal(num(t.got), num(t.outOf), num(t.finalMax), num(t.target)) : null;
  const [g, setG] = useState<{ credits: string; gp: string }[]>([{ credits: "", gp: "" }]);
  const s = sgpa(g.filter((r) => r.credits && r.gp).map((r) => ({ credits: num(r.credits), gradePoint: num(r.gp) })));

  return (
    <div className="space-y-5">
      <div className="space-y-2 rounded-xl border p-3">
        <p className="text-sm font-semibold">Overall percentage</p>
        {subs.map((r, i) => (
          <div key={i} className="grid grid-cols-5 gap-2">
            <input className={`${inp} col-span-2`} placeholder="Subject" value={r.name} onChange={(e) => setSubs(subs.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
            <input className={inp} inputMode="decimal" placeholder="Got" value={r.obtained} onChange={(e) => setSubs(subs.map((x, j) => j === i ? { ...x, obtained: e.target.value.replace(/[^\d.]/g, "") } : x))} />
            <input className={inp} inputMode="decimal" placeholder="Out of" value={r.max} onChange={(e) => setSubs(subs.map((x, j) => j === i ? { ...x, max: e.target.value.replace(/[^\d.]/g, "") } : x))} />
            <button className="text-xs text-red-500" onClick={() => setSubs(subs.length > 1 ? subs.filter((_, j) => j !== i) : subs)}>Remove</button></div>))}
        <button className="text-xs underline" onClick={() => setSubs([...subs, { name: "", obtained: "", max: "100" }])}>+ Add subject</button>
        {pct !== null && parsed.some((p) => p.obtained > 0) && <p className="text-sm">Total: <strong>{pct}%</strong> · {classOf(pct)} <span className="text-xs opacity-60">(typical bands; check your board's rules)</span></p>}
      </div>

      <div className="space-y-2 rounded-xl border p-3">
        <p className="text-sm font-semibold">How many marks do I need in the final exam?</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <label className="text-[11px]">Marks I have<input className={inp} inputMode="decimal" placeholder="Marks I have (internals)" value={t.got} onChange={(e) => setT({ ...t, got: e.target.value.replace(/[^\d.]/g, "") })} /></label>
          <label className="text-[11px]">Out of<input className={inp} inputMode="decimal" placeholder="Those are out of" value={t.outOf} onChange={(e) => setT({ ...t, outOf: e.target.value.replace(/[^\d.]/g, "") })} /></label>
          <label className="text-[11px]">Final exam max<input className={inp} inputMode="decimal" placeholder="Final exam is out of" value={t.finalMax} onChange={(e) => setT({ ...t, finalMax: e.target.value.replace(/[^\d.]/g, "") })} /></label>
          <label className="text-[11px]">Target %<input className={inp} inputMode="decimal" placeholder="Target %" value={t.target} onChange={(e) => setT({ ...t, target: e.target.value.replace(/[^\d.]/g, "") })} /></label>
        </div>
        {need && <p className="text-sm">{need.kind === "done" ? "✅ You've already secured that target, even with 0 in the final." : need.kind === "impossible" ? `⚠️ Not reachable. Even full marks in the final gives ${need.best}%. Try a lower target.` : <>🎯 You need at least <strong>{need.marks}</strong> out of {t.finalMax} in the final exam.</>}</p>}
      </div>

      <div className="space-y-2 rounded-xl border p-3">
        <p className="text-sm font-semibold">SGPA calculator</p>
        {g.map((r, i) => (
          <div key={i} className="grid grid-cols-3 gap-2">
            <input className={inp} inputMode="decimal" placeholder="Credits" value={r.credits} onChange={(e) => setG(g.map((x, j) => j === i ? { ...x, credits: e.target.value.replace(/[^\d.]/g, "") } : x))} />
            <input className={inp} inputMode="decimal" placeholder="Grade point (0-10)" value={r.gp} onChange={(e) => setG(g.map((x, j) => j === i ? { ...x, gp: e.target.value.replace(/[^\d.]/g, "") } : x))} />
            <button className="text-xs text-red-500" onClick={() => setG(g.length > 1 ? g.filter((_, j) => j !== i) : g)}>Remove</button></div>))}
        <button className="text-xs underline" onClick={() => setG([...g, { credits: "", gp: "" }])}>+ Add subject</button>
        {s !== null && <p className="text-sm">SGPA: <strong>{s}</strong></p>}
      </div>
    </div>
  );
}
