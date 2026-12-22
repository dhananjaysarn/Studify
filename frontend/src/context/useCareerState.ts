import { useCallback, useMemo, useState } from "react";
import { api } from "../services/api";
import { normalizeCertification, normalizeGoal, normalizeProject, normalizeSkill } from "../services/normalizers";
import type { ApplicationStatus, CareerProfile, Certification, Goal, Opportunity, Project, ResumeData, RoadmapItem, Skill } from "../types";
import { type ApiRecord, apiList, text } from "./appHelpers";
import { mapCertifications, mapGoals, mapOpportunities, mapProjects, mapRoadmap, mapSkills } from "./appMappers";

const emptyCareer: CareerProfile = { role: "", industry: "", readiness: 0, targetDate: "", careerGoal: "", matchScore: 0 };

/** Raw server answers the career part needs after sign-in. */
export type CareerHydration = {
  goals: unknown;
  roadmap: unknown;
  opportunities: unknown;
  applications: unknown;
  skills: unknown;
  projects: unknown;
  certifications: unknown;
  career: ApiRecord | null;
  resume: ResumeData | null;
};

/** Career side of the app: opportunities, skills, projects, goals, roadmap, certifications, career profile, resume.
 *  `onTargetRole` keeps the profile's target role in step when the career role changes. */
export function useCareerState(showToast: (message: string) => void, onTargetRole: (role: string) => void) {
  const [career, setCareer] = useState<CareerProfile>(emptyCareer);
  const [resume, setResume] = useState<ResumeData>({ summary: "", education: [], achievements: [], links: [] });
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapItem[]>([]);

  const toggleOpportunitySaved = useCallback(
    async (id: string) => {
      const opportunity = opportunities.find((item) => item.id === id);
      if (!opportunity) return;
      try {
        if (opportunity.applicationStatus === "Saved") {
          await api.delete(`/opportunities/${id}/save/`);
          setOpportunities((items) => items.map((item) => (item.id === id ? { ...item, applicationStatus: "New" } : item)));
        } else {
          const response = await api.post<ApiRecord>(`/opportunities/${id}/save/`, {});
          setOpportunities((items) => items.map((item) => (item.id === id ? { ...item, applicationStatus: text(response?.status, "Saved") as ApplicationStatus } : item)));
        }
        showToast("Opportunity saved status updated");
      } catch {
        showToast("Could not update saved opportunity");
      }
    },
    [opportunities, showToast]
  );

  const updateApplicationStatus = useCallback(
    async (id: string, status: ApplicationStatus) => {
      try {
        const applicationId = opportunities.find((item) => item.id === id)?.applicationId;
        const response = applicationId ? await api.patch<ApiRecord>(`/applications/${applicationId}/`, { status }) : await api.post<ApiRecord>("/applications/", { opportunity: id, status });
        if (response) setOpportunities((items) => items.map((item) => (item.id === id ? { ...item, applicationStatus: text(response.status, status) as ApplicationStatus } : item)));
        showToast(`Status updated to ${status}`);
      } catch {
        showToast("Could not update application");
      }
    },
    [opportunities, showToast]
  );

  const updateSkill = useCallback(
    async (id: string, progress: number) => {
      try {
        const response = await api.patch<ApiRecord>(`/skills/${id}/`, { progress: Math.min(100, progress) });
        if (response) setSkills((items) => items.map((item) => (item.id === id ? normalizeSkill(response) : item)));
      } catch {
        showToast("Could not update skill");
      }
    },
    [showToast]
  );

  const addSkill = useCallback(
    async (skill: Omit<Skill, "id">) => {
      try {
        const response = await api.post<ApiRecord>("/skills/", skill);
        if (!response) throw new Error("The server did not confirm the skill was saved.");
        setSkills((items) => [...items, normalizeSkill(response)]);
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not add skill");
        return false;
      }
    },
    [showToast]
  );

  const deleteSkill = useCallback(
    async (id: string) => {
      try {
        await api.delete(`/skills/${id}/`);
        setSkills((items) => items.filter((item) => item.id !== id));
        showToast("Skill deleted");
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not delete skill");
        return false;
      }
    },
    [showToast]
  );

  const addProject = useCallback(
    async (project: Omit<Project, "id">) => {
      try {
        const response = await api.post<ApiRecord>("/projects/", project);
        if (!response) throw new Error("The server did not confirm the project was saved.");
        setProjects((items) => [normalizeProject(response), ...items]);
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not add project");
        return false;
      }
    },
    [showToast]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      try {
        await api.delete(`/projects/${id}/`);
        setProjects((items) => items.filter((item) => item.id !== id));
      } catch {
        showToast("Could not delete project");
      }
    },
    [showToast]
  );

  const addGoal = useCallback(
    async (goal: Omit<Goal, "id">) => {
      try {
        const response = await api.post<ApiRecord>("/goals/", goal);
        if (!response) throw new Error("The server did not confirm the goal was saved.");
        setGoals((items) => [normalizeGoal(response), ...items]);
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not save goal");
        return false;
      }
    },
    [showToast]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      try {
        await api.delete(`/goals/${id}/`);
        setGoals((items) => items.filter((item) => item.id !== id));
        showToast("Goal deleted");
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not delete goal");
        return false;
      }
    },
    [showToast]
  );

  const updateGoal = useCallback(
    async (id: string, updates: Partial<Goal>) => {
      try {
        const response = await api.patch<ApiRecord>(`/goals/${id}/`, updates);
        if (response) setGoals((items) => items.map((item) => (item.id === id ? normalizeGoal(response) : item)));
      } catch {
        showToast("Could not update goal");
      }
    },
    [showToast]
  );

  const completeGoal = useCallback(
    async (id: string) => {
      try {
        const response = await api.patch<ApiRecord>(`/goals/${id}/complete/`, {});
        if (response) setGoals((items) => items.map((item) => (item.id === id ? normalizeGoal(response) : item)));
        showToast("Goal completed!");
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not complete goal");
      }
    },
    [showToast]
  );

  const toggleRoadmapItem = useCallback(
    async (id: string) => {
      const item = roadmap.find((entry) => entry.id === id);
      if (!item) return;
      const nextStatus = item.status === "Completed" ? "Current" : "Completed";
      try {
        const response = await api.patch<ApiRecord>(`/roadmap/${id}/`, { status: nextStatus });
        if (response) {
          setRoadmap((items) =>
            items.map((entry) =>
              entry.id === id
                ? {
                    ...entry,
                    status: text(response.status, nextStatus) as RoadmapItem["status"],
                  }
                : entry
            )
          );
        }
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not update roadmap item");
      }
    },
    [roadmap, showToast]
  );

  const updateCertifications = useCallback(
    async (certs: Certification[]) => {
      try {
        const currentIds = new Set(certifications.map((item) => item.id));
        const nextIds = new Set(certs.map((item) => item.id));
        await Promise.all([
          ...certs.map((cert) => (currentIds.has(cert.id) ? api.patch<ApiRecord>(`/certifications/${cert.id}/`, cert) : api.post<ApiRecord>("/certifications/", cert))),
          ...certifications.filter((cert) => !nextIds.has(cert.id)).map((cert) => api.delete(`/certifications/${cert.id}/`)),
        ]);
        const response = await api.get<unknown>("/certifications/");
        if (response) setCertifications(apiList<ApiRecord>(response).map(normalizeCertification));
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not update certifications");
        return false;
      }
    },
    [certifications, showToast]
  );

  const deleteCertification = useCallback(
    async (id: string) => {
      try {
        await api.delete(`/certifications/${id}/`);
        setCertifications((items) => items.filter((item) => item.id !== id));
        showToast("Certificate deleted");
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not delete certificate");
        return false;
      }
    },
    [showToast]
  );

  const updateCareer = useCallback(
    async (updates: Partial<CareerProfile>) => {
      try {
        const response = await api.patch<CareerProfile>("/career/profile/me/", updates);
        setCareer((current) => response ?? { ...current, ...updates });
        if (updates.role) onTargetRole(updates.role);
        showToast("Career profile updated");
        return true;
      } catch {
        showToast("Could not update career profile");
        return false;
      }
    },
    [showToast]
  );

  const updateResume = useCallback(
    async (updates: Partial<ResumeData>) => {
      try {
        const response = await api.patch<ResumeData>("/career/resume/me/", updates);
        setResume((current) => response ?? { ...current, ...updates });
        showToast("Resume saved");
        return true;
      } catch {
        showToast("Could not save resume");
        return false;
      }
    },
    [showToast]
  );

  const hydrate = useCallback((d: CareerHydration) => {
    setGoals(mapGoals(d.goals));
    setRoadmap(mapRoadmap(d.roadmap));
    setOpportunities(mapOpportunities(d.opportunities, d.applications));
    setSkills(mapSkills(d.skills));
    setProjects(mapProjects(d.projects));
    setCertifications(mapCertifications(d.certifications));
    if (d.career) setCareer((current) => ({ ...current, ...(d.career as Partial<CareerProfile>) }));
    if (d.resume) setResume(d.resume);
  }, []);

  const value = useMemo(
    () => ({
      career,
      resume,
      opportunities,
      skills,
      projects,
      goals,
      certifications,
      roadmap,
      toggleOpportunitySaved,
      updateApplicationStatus,
      updateSkill,
      addSkill,
      deleteSkill,
      addProject,
      deleteProject,
      addGoal,
      updateGoal,
      deleteGoal,
      completeGoal,
      toggleRoadmapItem,
      updateCertifications,
      deleteCertification,
      updateCareer,
      updateResume,
    }),
    [
      career,
      resume,
      opportunities,
      skills,
      projects,
      goals,
      certifications,
      roadmap,
      toggleOpportunitySaved,
      updateApplicationStatus,
      updateSkill,
      addSkill,
      deleteSkill,
      addProject,
      deleteProject,
      addGoal,
      updateGoal,
      deleteGoal,
      completeGoal,
      toggleRoadmapItem,
      updateCertifications,
      deleteCertification,
      updateCareer,
      updateResume,
    ]
  );

  return { value, hydrate };
}
