import { useCallback, useMemo, useState } from "react";
import { api } from "../services/api";
import { normalizeAssignment, normalizeMaterial, normalizeNote, normalizeTask, toAssignmentPayload, toNotePayload } from "../services/normalizers";
import type { Assignment, Document, Note, PaperAttempt, PracticalSubmission, ProductivityTask, StudyMaterial } from "../types";
import { type ApiRecord, apiList, normalizeDocument } from "./appHelpers";
import { mapMaterials, mapNotes, mapPaperAttempts, mapPracticalSubmissions, mapSavedPaperIds, mapTasks } from "./appMappers";

/** Raw server answers the study part needs after sign-in. */
export type StudyHydration = {
  assignments: unknown;
  documents: unknown;
  notes: unknown;
  materials: unknown;
  tasks: unknown;
  paperAttempts: unknown;
  savedPapers: unknown;
  practicalSubmissions: unknown;
};

/** Study side of the app: assignments, notes, materials, documents, tasks, paper attempts, practicals. */
export function useStudyState(showToast: (message: string) => void) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterial[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [tasks, setTasks] = useState<ProductivityTask[]>([]);
  const [paperAttempts, setPaperAttempts] = useState<PaperAttempt[]>([]);
  const [savedPaperIds, setSavedPaperIds] = useState<string[]>([]);
  const [assignmentDrafts, setAssignmentDrafts] = useState<Record<string, { answer: string; feedback?: any; status: string }>>({});
  const [practicalSubmissions, setPracticalSubmissions] = useState<Record<string, PracticalSubmission>>({});

  const recordPaperAttempt = useCallback(
    async (attempt: PaperAttempt) => {
      try {
        const response = await api.post<ApiRecord>("/paper-attempts/", { paper_id: attempt.paperId, payload: attempt });
        const persisted = response?.payload as PaperAttempt | undefined;
        setPaperAttempts((prev) => [persisted ?? attempt, ...prev.filter((item) => item.id !== attempt.id)]);
      } catch {
        showToast("Could not save paper attempt");
      }
    },
    [showToast]
  );

  const togglePaperSaved = useCallback(
    async (id: string) => {
      try {
        const response = await api.post<ApiRecord>("/saved-papers/toggle/", { paper_id: id });
        const saved = Boolean(response?.saved);
        setSavedPaperIds((prev) => (saved ? [...new Set([...prev, id])] : prev.filter((pId) => pId !== id)));
      } catch {
        showToast("Could not update saved paper");
      }
    },
    [showToast]
  );

  const saveAssignmentDraft = useCallback(
    async (assignmentId: string, answer: string, status = "in_progress", feedback?: any) => {
      setAssignmentDrafts((prev) => {
        const updated = {
          ...prev,
          [assignmentId]: { answer, status, feedback: feedback || prev[assignmentId]?.feedback },
        };
        return updated;
      });
      try {
        await api.patch(`/assignments/${assignmentId}/submission/`, {
          answer,
          status: status === "submitted" ? "submitted" : "draft",
        });
      } catch {
        showToast("Could not save assignment draft");
      }
    },
    [showToast]
  );

  const savePracticalSubmission = useCallback(
    async (submission: PracticalSubmission) => {
      setPracticalSubmissions((prev) => ({ ...prev, [submission.practicalId]: submission }));
      try {
        await api.post("/practical-submissions/", {
          practical_id: submission.practicalId,
          code: submission.code,
          output: submission.output,
          status: submission.status,
          last_tested_at: submission.lastTestedAt ?? null,
          notes: submission.notes ?? "",
        });
      } catch {
        showToast("Could not save practical submission");
      }
    },
    [showToast]
  );

  // Calculate dynamic Exam Readiness percentage

  const completeAssignment = useCallback(
    async (id: string) => {
      try {
        const response = await api.patch<ApiRecord>(`/assignments/${id}/complete/`, {});
        if (response) setAssignments((items) => items.map((item) => (item.id === id ? normalizeAssignment(response) : item)));
        showToast("Assignment marked complete");
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not complete assignment");
      }
    },
    [showToast]
  );

  const addAssignment = useCallback(
    async (assignment: Omit<Assignment, "id">) => {
      try {
        const response = await api.post<ApiRecord>("/assignments/", toAssignmentPayload(assignment));
        if (response) setAssignments((items) => [normalizeAssignment(response), ...items]);
        showToast("Assignment added");
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not save assignment");
        return false;
      }
    },
    [showToast]
  );

  const deleteAssignment = useCallback(
    async (id: string) => {
      try {
        await api.delete(`/assignments/${id}/`);
        setAssignments((items) => items.filter((item) => item.id !== id));
        showToast("Assignment deleted");
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not delete assignment");
        return false;
      }
    },
    [showToast]
  );

  const updateAssignment = useCallback(
    async (id: string, updates: Partial<Assignment>) => {
      try {
        const response = await api.patch<ApiRecord>(`/assignments/${id}/`, toAssignmentPayload(updates));
        if (response) setAssignments((items) => items.map((item) => (item.id === id ? normalizeAssignment(response) : item)));
      } catch {
        showToast("Could not update assignment");
      }
    },
    [showToast]
  );

  const saveNote = useCallback(
    async (note: Note) => {
      try {
        const exists = notes.some((item) => item.id === note.id);
        const response = exists ? await api.patch<ApiRecord>(`/notes/${note.id}/`, toNotePayload(note)) : await api.post<ApiRecord>("/notes/", toNotePayload(note));
        if (response) setNotes((items) => [normalizeNote(response), ...items.filter((item) => item.id !== note.id)]);
        showToast("Note saved");
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not save note");
        return false;
      }
    },
    [notes, showToast]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      try {
        await api.delete(`/notes/${id}`);
        setNotes((items) => items.filter((item) => item.id !== id));
        showToast("Note deleted");
      } catch {
        showToast("Could not delete note");
      }
    },
    [showToast]
  );

  const toggleNoteFavorite = useCallback(
    async (id: string) => {
      try {
        const response = await api.patch<ApiRecord>(`/notes/${id}/favorite/`, {});
        if (response) setNotes((items) => items.map((item) => (item.id === id ? normalizeNote(response) : item)));
      } catch {
        showToast("Could not update note");
      }
    },
    [showToast]
  );

  const toggleMaterialFavorite = useCallback(
    async (id: string) => {
      const material = studyMaterials.find((item) => item.id === id);
      if (!material) return;
      try {
        const response = await api.patch<ApiRecord>(`/materials/${id}/`, { favorite: !material.favorite });
        if (response) setStudyMaterials((items) => items.map((item) => (item.id === id ? normalizeMaterial(response) : item)));
      } catch {
        showToast("Could not update material");
      }
    },
    [showToast, studyMaterials]
  );

  const toggleMaterialSaved = useCallback(
    async (id: string) => {
      try {
        const response = await api.patch<ApiRecord>(`/materials/${id}/save/`, {});
        if (response) setStudyMaterials((items) => items.map((item) => (item.id === id ? normalizeMaterial(response) : item)));
        showToast("Material saved status updated");
      } catch {
        showToast("Could not update material");
      }
    },
    [showToast]
  );

  const toggleTask = useCallback(
    async (id: string) => {
      try {
        const response = await api.patch<ApiRecord>(`/tasks/${id}/toggle/`, {});
        if (response) setTasks((items) => items.map((item) => (item.id === id ? normalizeTask(response) : item)));
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not update task");
      }
    },
    [showToast]
  );

  const addTask = useCallback(
    async (title: string, priority: ProductivityTask["priority"] = "medium") => {
      try {
        const response = await api.post<ApiRecord>("/tasks/", { title, priority, completed: false });
        if (!response) throw new Error("The server did not confirm the task was saved.");
        setTasks((items) => [normalizeTask(response), ...items]);
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not save task");
        return false;
      }
    },
    [showToast]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      try {
        await api.delete(`/tasks/${id}/`);
        setTasks((items) => items.filter((item) => item.id !== id));
        showToast("Task deleted");
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Could not delete task");
        return false;
      }
    },
    [showToast]
  );

  const uploadDocument = useCallback(
    async (file: File, subject: string) => {
      const temporaryId = crypto.randomUUID();
      setDocuments((items) => [{ id: temporaryId, name: file.name, subject, uploadedAt: "Just now", status: "uploading" }, ...items]);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("subject", subject);
        const response = await api.upload<ApiRecord>("/documents/", formData);
        if (!response) throw new Error("Document upload returned no response");
        setDocuments((items) => [normalizeDocument(response), ...items.filter((item) => item.id !== temporaryId)]);
        showToast("Document uploaded");
      } catch {
        setDocuments((items) => items.map((item) => (item.id === temporaryId ? { ...item, status: "failed" } : item)));
        showToast("Could not upload document");
      }
    },
    [showToast]
  );

  const examReadinessPercentage = useMemo(() => {
    if (!paperAttempts.length && !assignments.length) return null;
    const scores: number[] = [];
    if (paperAttempts.length) {
      scores.push(paperAttempts.reduce((total, attempt) => total + attempt.percentage, 0) / paperAttempts.length);
    }
    if (assignments.length) {
      scores.push((assignments.filter((assignment) => assignment.status === "completed").length / assignments.length) * 100);
    }
    return Math.round(scores.reduce((total, score) => total + score, 0) / scores.length);
  }, [paperAttempts, assignments]);

  const hydrate = useCallback((d: StudyHydration) => {
    setAssignments(apiList<ApiRecord>(d.assignments).map(normalizeAssignment));
    setDocuments(apiList<ApiRecord>(d.documents).map(normalizeDocument));
    setNotes(mapNotes(d.notes));
    setStudyMaterials(mapMaterials(d.materials));
    setTasks(mapTasks(d.tasks));
    setPaperAttempts(mapPaperAttempts(d.paperAttempts));
    setSavedPaperIds(mapSavedPaperIds(d.savedPapers));
    setPracticalSubmissions(mapPracticalSubmissions(d.practicalSubmissions));
  }, []);

  const value = useMemo(
    () => ({
      assignments,
      notes,
      studyMaterials,
      documents,
      tasks,
      paperAttempts,
      savedPaperIds,
      assignmentDrafts,
      practicalSubmissions,
      examReadinessPercentage,
      recordPaperAttempt,
      togglePaperSaved,
      saveAssignmentDraft,
      savePracticalSubmission,
      completeAssignment,
      addAssignment,
      deleteAssignment,
      updateAssignment,
      saveNote,
      deleteNote,
      toggleNoteFavorite,
      toggleMaterialFavorite,
      toggleMaterialSaved,
      toggleTask,
      addTask,
      deleteTask,
      uploadDocument,
    }),
    [
      assignments,
      notes,
      studyMaterials,
      documents,
      tasks,
      paperAttempts,
      savedPaperIds,
      assignmentDrafts,
      practicalSubmissions,
      examReadinessPercentage,
      recordPaperAttempt,
      togglePaperSaved,
      saveAssignmentDraft,
      savePracticalSubmission,
      completeAssignment,
      addAssignment,
      deleteAssignment,
      updateAssignment,
      saveNote,
      deleteNote,
      toggleNoteFavorite,
      toggleMaterialFavorite,
      toggleMaterialSaved,
      toggleTask,
      addTask,
      deleteTask,
      uploadDocument,
    ]
  );

  return { value, hydrate };
}
