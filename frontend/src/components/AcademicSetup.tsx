import ThemedSelect from "./ui/ThemedSelect";
import ThemedDateTimePicker from "./ui/ThemedDateTimePicker";
import { useState } from "react";
import { api } from "../services/api";
import type { Subject } from "../types";

const inp = "rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Add the semester's real subjects, classes, exams and marks. Saved to the student's account. */
export default function AcademicSetup({ subjects, reload }: { subjects: Subject[]; reload: () => Promise<void> }) {
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(subjects.length === 0); // stays as the student left it
  const [sub, setSub] = useState({ name: "", code: "", faculty: "" });
  const [cls, setCls] = useState({ subject: "", day: "Mon", start: "09:00", end: "10:00", room: "" });
  const [ex, setEx] = useState({ subject: "", date: "", time: "10:00", type: "Final exam" });
  const [rs, setRs] = useState({ subject: "", marks: "", total: "100", grade: "", semester: "" });
  const run = async (fn: () => Promise<unknown>, ok: string) => { setMsg(""); try { await fn(); await reload(); setMsg(ok); } catch (e) { setMsg(e instanceof Error ? e.message : "Something went wrong."); } };
  const opts = subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>);

  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-2xl border border-[var(--color-border)] p-4">
      <summary className="cursor-pointer text-sm font-semibold">Set up my semester: subjects, classes, exams, marks</summary>
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        <div className="space-y-2"><p className="text-xs font-semibold">1. Add a subject</p>
          <div className="grid grid-cols-3 gap-2"><input className={inp} placeholder="Name" value={sub.name} onChange={(e) => setSub({ ...sub, name: e.target.value })} /><input className={inp} placeholder="Code" value={sub.code} onChange={(e) => setSub({ ...sub, code: e.target.value })} /><input className={inp} placeholder="Faculty" value={sub.faculty} onChange={(e) => setSub({ ...sub, faculty: e.target.value })} /></div>
          <button className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs text-white" onClick={() => sub.name.trim() && run(() => api.post("/academics/subjects/", { name: sub.name.trim(), code: sub.code.trim() || sub.name.trim().slice(0, 6).toUpperCase(), faculty: sub.faculty }).then(() => setSub({ name: "", code: "", faculty: "" })), "Subject added.")}>Add subject</button></div>
        <div className="space-y-2"><p className="text-xs font-semibold">2. Add a class to your timetable</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5"><ThemedSelect className={inp} value={cls.subject} onChange={(e) => setCls({ ...cls, subject: e.target.value })}><option value="">Subject</option>{opts}</ThemedSelect>
            <ThemedSelect className={inp} value={cls.day} onChange={(e) => setCls({ ...cls, day: e.target.value })}>{days.map((d) => <option key={d}>{d}</option>)}</ThemedSelect>
            <ThemedDateTimePicker type="time" aria-label="Class start time" value={cls.start} onChange={(start) => setCls({ ...cls, start })} /><ThemedDateTimePicker type="time" aria-label="Class end time" value={cls.end} onChange={(end) => setCls({ ...cls, end })} />
            <input className={inp} placeholder="Room" value={cls.room} onChange={(e) => setCls({ ...cls, room: e.target.value })} /></div>
          <button className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs text-white" onClick={() => cls.subject && run(() => api.post("/academics/timetable/", { subject: Number(cls.subject), day: cls.day, start_time: cls.start, end_time: cls.end, room: cls.room }), "Class added.")}>Add class</button></div>
        <div className="space-y-2"><p className="text-xs font-semibold">3. Add an exam</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><ThemedSelect className={inp} value={ex.subject} onChange={(e) => setEx({ ...ex, subject: e.target.value })}><option value="">Subject</option>{subjects.map((s) => <option key={s.id}>{s.name}</option>)}</ThemedSelect>
            <ThemedDateTimePicker type="date" aria-label="Exam date" value={ex.date} onChange={(date) => setEx({ ...ex, date })} /><ThemedDateTimePicker type="time" aria-label="Exam time" value={ex.time} onChange={(time) => setEx({ ...ex, time })} /><input className={inp} placeholder="Type" value={ex.type} onChange={(e) => setEx({ ...ex, type: e.target.value })} /></div>
          <button className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs text-white" onClick={() => ex.subject && ex.date && run(() => api.post("/exams/", { subject: ex.subject, date: ex.date, time: ex.time, exam_type: ex.type }), "Exam added.")}>Add exam</button></div>
        <div className="space-y-2"><p className="text-xs font-semibold">4. Add a result (shown in Results, with improvement tips)</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5"><ThemedSelect className={inp} value={rs.subject} onChange={(e) => setRs({ ...rs, subject: e.target.value })}><option value="">Subject</option>{opts}</ThemedSelect>
            <input className={inp} inputMode="decimal" placeholder="Marks" value={rs.marks} onChange={(e) => setRs({ ...rs, marks: e.target.value.replace(/[^\d.]/g, "") })} /><input className={inp} inputMode="decimal" placeholder="Out of" value={rs.total} onChange={(e) => setRs({ ...rs, total: e.target.value.replace(/[^\d.]/g, "") })} />
            <input className={inp} placeholder="Grade" value={rs.grade} onChange={(e) => setRs({ ...rs, grade: e.target.value })} /><input className={inp} placeholder="Semester" value={rs.semester} onChange={(e) => setRs({ ...rs, semester: e.target.value })} /></div>
          <button className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs text-white" onClick={() => rs.subject && rs.marks && run(() => api.post("/academics/results/", { subject: Number(rs.subject), marks: Number(rs.marks), total_marks: Number(rs.total), grade: rs.grade, semester: rs.semester }), "Result added.")}>Add result</button></div>
      </div>
      {msg && <p role="status" className="mt-3 text-xs">{msg}</p>}
    </details>
  );
}
