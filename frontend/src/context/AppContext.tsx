import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "../services/api";
import type { ResumeData } from "../types";
import { type ApiRecord } from "./appHelpers";
import type { AppContextValue } from "./appTypes";
import { useAiChat } from "./useAiChat";
import { useCareerState } from "./useCareerState";
import { useProfileState } from "./useProfileState";
import { useStudyState } from "./useStudyState";

/**
 * One place the whole app reads from (`useAppContext`). The work is split by area:
 *   useProfileState  - who is signed in, profile, settings, notifications
 *   useStudyState    - assignments, notes, materials, documents, tasks, papers, practicals
 *   useCareerState   - opportunities, skills, projects, goals, roadmap, certificates, career profile, resume
 *   useAiChat        - the AI mentor chat
 * This file only connects them: one toast, one load after sign-in, one combined value.
 */
const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current); // a new message gets its full 3 seconds
    toastTimer.current = window.setTimeout(() => setToast(null), 3000);
  }, []);
  const clearToast = useCallback(() => setToast(null), []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const [analytics, setAnalytics] = useState<AppContextValue["analytics"]>(null);

  const profile = useProfileState(showToast);
  const study = useStudyState(showToast);
  const { setStudent } = profile;
  const syncTargetRole = useCallback((role: string) => setStudent((s) => ({ ...s, targetRole: role })), [setStudent]);
  const career = useCareerState(showToast, syncTargetRole);
  const ai = useAiChat(showToast);

  const { isAuthenticated } = profile.value;
  const [loadFailed, setLoadFailed] = useState<string[]>([]);
  const { hydrate: hydrateProfile } = profile;
  const { hydrate: hydrateStudy } = study;
  const { hydrate: hydrateCareer } = career;

  // Everything is loaded once after sign-in; each area keeps its own part.
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    const load = async <T,>(path: string, domain: string): Promise<T | null> => {
      try {
        return await api.get<T>(path);
      } catch {
        if (!cancelled) setLoadFailed((prev) => (prev.includes(domain) ? prev : [...prev, domain]));
        return null;
      }
    };
    setLoadFailed([]);
    void (async () => {
      const [
        profileRes,
        assignments,
        notifications,
        notes,
        materials,
        documents,
        goals,
        tasks,
        roadmap,
        opportunities,
        applications,
        skills,
        projects,
        certifications,
        careerRes,
        resumeRes,
        analyticsRes,
        paperAttempts,
        savedPapers,
        practicalSubmissions,
      ] = await Promise.all([
        load<ApiRecord>("/profile/", "profile"),
        load<unknown>("/assignments/", "assignments"),
        load<unknown>("/notifications/", "notifications"),
        load<unknown>("/notes/", "notes"),
        load<unknown>("/materials/", "materials"),
        load<unknown>("/documents/", "documents"),
        load<unknown>("/goals/", "goals"),
        load<unknown>("/tasks/", "tasks"),
        load<unknown>("/roadmap/", "roadmap"),
        load<unknown>("/opportunities/", "opportunities"),
        load<unknown>("/applications/", "applications"),
        load<unknown>("/skills/", "skills"),
        load<unknown>("/projects/", "projects"),
        load<unknown>("/certifications/", "certifications"),
        load<ApiRecord>("/career/profile/me/", "career profile"),
        load<ResumeData>("/career/resume/me/", "resume"),
        load<AppContextValue["analytics"]>("/analytics/dashboard/", "analytics"),
        load<unknown>("/paper-attempts/", "paper attempts"),
        load<unknown>("/saved-papers/", "saved papers"),
        load<unknown>("/practical-submissions/", "practical submissions"),
      ]);
      if (cancelled) return;
      hydrateProfile(profileRes, notifications);
      hydrateStudy({ assignments, documents, notes, materials, tasks, paperAttempts, savedPapers, practicalSubmissions });
      hydrateCareer({ goals, roadmap, opportunities, applications, skills, projects, certifications, career: careerRes, resume: resumeRes });
      setAnalytics(analyticsRes);
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, hydrateProfile, hydrateStudy, hydrateCareer]);

  const value = useMemo<AppContextValue>(
    () => ({ ...profile.value, ...study.value, ...career.value, ...ai.value, analytics, loadFailed, toast, showToast, clearToast }),
    [profile.value, study.value, career.value, ai.value, analytics, loadFailed, toast, showToast, clearToast]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-100 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg" role="status">
          {toast}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppContext must be used within AppProvider");
  return context;
}
