import { Download, ClipboardCheck } from "lucide-react";
import { useState } from "react";
import Card from "./Card";
import AttachFiles from "./AttachFiles";
import { api } from "../services/api";
import { saveText, toCsv } from "../services/files";

type Row = { name: string; attended: number; total: number; target_percent: number };

export default function ProfileAttendance() {
  const [msg, setMsg] = useState("");
  async function report() {
    try {
      const d = await api.get<Row[] | { results: Row[] }>("/toolkit/attendance/");
      const rows = Array.isArray(d) ? d : (d?.results ?? []);
      if (!rows.length) return setMsg("No attendance recorded yet. Add subjects in Learn → Attendance.");
      saveText("studify-attendance.csv", toCsv([["Subject", "Attended", "Total", "Percentage", "Required %"],
        ...rows.map((r) => [r.name, r.attended, r.total, r.total ? Math.round((r.attended / r.total) * 100) : 0, r.target_percent])]));
      setMsg("Report downloaded.");
    } catch { setMsg("Couldn't build the report. Is the backend running?"); }
  }
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><ClipboardCheck size={18} /></div>
        <div><p className="text-xs text-[var(--color-text-muted)]">ATTENDANCE</p><h2 className="text-base font-semibold text-[var(--color-text)]">Attendance sheets</h2></div>
        <button type="button" onClick={report} className="ml-auto flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs"><Download size={13} />Download my attendance (CSV)</button>
      </div>
      <p className="mt-2 text-xs opacity-70">Upload your college attendance sheet (CSV, Excel, PDF or photo). It shows up in Learn → Attendance. A CSV with Subject, Attended, Total columns can be imported into the tracker there.</p>
      <AttachFiles category="attendance" label="Upload attendance sheet" />
      {msg && <p role="status" className="mt-2 text-xs">{msg}</p>}
    </Card>
  );
}
