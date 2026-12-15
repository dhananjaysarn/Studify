import { useEffect, useState } from "react";
import { api } from "../services/api";

export type Learner = {
  address: string; department: string; year: string; course: string; board: string;
  understanding: "Beginner" | "Intermediate" | "Advanced";
  difficulty: "Easy" | "Medium" | "Hard";
  standing: "Topper" | "Average" | "Backbencher";
  goals: string;
};
export type ScheduleInput = {
  wake: string; sleep: string; collegeStart: string; collegeEnd: string;
  studyHours: number; subjects: string; weakSubjects: string; examDate: string; freeDays: string[];
};
export type GalleryItem = { id: string; name: string; category: string; dataUrl: string; addedAt: string };
export type Signal = { at: string; type: string; detail: string };
export type StudyProfile = { learner: Learner; schedule: ScheduleInput; gallery: GalleryItem[]; signals: Signal[]; links: Record<string, string> };

const KEY = "studify_study_profile";
const defaults: StudyProfile = {
  learner: { address: "", department: "", year: "", course: "", board: "", understanding: "Intermediate", difficulty: "Medium", standing: "Average", goals: "" },
  schedule: { wake: "06:30", sleep: "23:00", collegeStart: "09:00", collegeEnd: "16:00", studyHours: 3, subjects: "", weakSubjects: "", examDate: "", freeDays: ["Sun"] },
  gallery: [], signals: [], links: {},
};

function load(): StudyProfile {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return defaults; }
}
function save(p: StudyProfile) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); window.dispatchEvent(new Event("studify:profile")); }
  catch { /* storage full (large images) */ }
}

export function logSignal(type: string, detail: string) {
  if (api.isConfigured) void api.post("/activity/", { type: type.toLowerCase().replace(/[^a-z_]/g, "_").slice(0, 30) || "event", detail: detail.slice(0, 200) }).catch(() => undefined);
  const p = load();
  p.signals = [...p.signals, { at: new Date().toISOString(), type, detail: detail.slice(0, 120) }].slice(-30);
  save(p);
}

export function useStudyProfile() {
  const [profile, setProfile] = useState<StudyProfile>(load);
  useEffect(() => {
    const sync = () => setProfile(load());
    window.addEventListener("studify:profile", sync);
    return () => window.removeEventListener("studify:profile", sync);
  }, []);
  const update = (patch: Partial<StudyProfile>) => { const next = { ...load(), ...patch }; save(next); setProfile(next); };
  return { profile, update };
}
