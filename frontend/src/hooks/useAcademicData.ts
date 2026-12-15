import { useCallback, useEffect, useState } from "react";
import { useAppContext } from "../context/AppContext";
import { api } from "../services/api";
import type { AcademicProfile, AttendanceRecord, Exam, Result, Subject, TimetableItem } from "../types";

type Raw = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const list = (d: unknown): Raw[] => (Array.isArray(d) ? d : ((d as { results?: Raw[] })?.results ?? []));
const hhmm = (t: unknown) => String(t ?? "").slice(0, 5);

export type AcademicData = {
  academicProfile: AcademicProfile; attendanceRecords: AttendanceRecord[]; exams: Exam[]; results: Result[]; subjects: Subject[]; timetable: TimetableItem[];
  average: number | null; loading: boolean; error: string; reload: () => Promise<void>;
};

/** Learn's data. The student's own records from the backend. */
export function useAcademicData(): AcademicData {
  const { student } = useAppContext();
  const [d, setD] = useState({ subjects: [] as Subject[], att: [] as AttendanceRecord[], tt: [] as TimetableItem[], ex: [] as Exam[], res: [] as Result[] });
  const [loading, setLoading] = useState(api.isConfigured);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!api.isConfigured) return;
    try {
      const [s, a, t, e, r] = await Promise.all([api.get("/academics/subjects/"), api.get("/toolkit/attendance/"), api.get("/academics/timetable/"), api.get("/exams/"), api.get("/academics/results/")]);
      const subjects: Subject[] = list(s).map((x) => ({ id: String(x.id), name: x.name, code: x.code, faculty: x.faculty ?? "", progress: x.progress ?? 0, attendance: Number(x.attendance ?? 0), currentTopic: x.current_topic ?? "", nextAction: x.next_action ?? "", syllabusTotal: x.syllabus_total ?? 0, syllabusCompleted: x.syllabus_completed ?? 0 }));
      const nameById = new Map(subjects.map((x) => [x.id, x.name]));
      setD({
        subjects,
        att: list(a).map((x) => ({ subjectId: String(x.id), subject: x.name, attended: x.attended, total: x.total, percentage: x.percentage, warning: x.status === "short", classesRequired: x.must_attend ?? 0 })),
        tt: list(t).map((x) => ({ id: String(x.id), day: x.day, subject: nameById.get(String(x.subject)) ?? "Class", time: `${hhmm(x.start_time)} - ${hhmm(x.end_time)}`, room: x.room ?? "", faculty: x.faculty ?? "" })),
        ex: list(e).map((x) => ({ id: String(x.id), subject: x.subject, subjectId: x.subject_id ?? "", date: x.date ?? "", time: hhmm(x.time), type: x.exam_type ?? "", progress: x.progress ?? 0, syllabus: Array.isArray(x.syllabus) ? x.syllabus : [] })),
        res: list(r).map((x) => ({ id: String(x.id), subject: x.subject_name, marks: Number(x.percentage), grade: x.grade ?? "", semester: x.semester ?? "" })),
      });
      setError("");
    } catch { setError("Couldn't load your academic data."); }
    setLoading(false);
  }, []);
  useEffect(() => { void reload(); }, [reload]);

  const attended = d.att.reduce((t, r) => t + r.attended, 0), total = d.att.reduce((t, r) => t + r.total, 0);
  const average = d.res.length ? Math.round(d.res.reduce((t, r) => t + r.marks, 0) / d.res.length) : null;
  const soon = d.ex.filter((x) => x.date && (new Date(x.date).getTime() - Date.now()) / 86400000 <= 7 && new Date(x.date).getTime() >= Date.now() - 86400000);
  const alerts = [...d.att.filter((r) => r.warning).map((r) => `${r.subject} attendance is ${r.percentage}%. Attend the next ${r.classesRequired} lectures to reach 75%.`),
    ...soon.map((x) => `${x.subject} ${x.type || "exam"} is on ${x.date}.`)];
  return {
    academicProfile: { semester: student.semester || "", cgpa: average ?? 0, attendanceTarget: 75, overallAttendance: total ? Math.round((attended * 1000) / total) / 10 : 0, alerts },
    attendanceRecords: d.att, exams: d.ex, results: d.res, subjects: d.subjects, timetable: d.tt, average, loading, error, reload,
  };
}
