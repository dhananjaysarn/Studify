import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAcademicData } from "../../hooks/useAcademicData";
import { useAppContext } from "../../context/AppContext";
import { type Assignment, type MaterialType, type Note, type QuestionPaper, type StudyMaterial, type Subject } from "../../types";

export type Tab = "overview" | "live" | "materials" | "notes" | "papers" | "schedule" | "results" | "documents" | "toolkit";

export const materialTypes: (MaterialType | "All")[] = ["All", "PDF", "Notes", "Video", "Lecture", "Presentation", "Document", "Previous Question Paper", "Reference Link"];

export function useLearnPage() {
  const navigate = useNavigate();
  const {
    assignments,
    completeAssignment,
    addAssignment,
    deleteAssignment,
    notes,
    saveNote,
    deleteNote,
    toggleNoteFavorite,
    studyMaterials,
    toggleMaterialFavorite,
    toggleMaterialSaved,
    documents,
    uploadDocument,
    sendAiMessage,
    showToast,
    paperAttempts,
    recordPaperAttempt,
    savedPaperIds,
    togglePaperSaved,
    examReadinessPercentage,
  } = useAppContext();
  const { academicProfile, attendanceRecords, exams, results, subjects, timetable, average, error: dataError, reload } = useAcademicData();

  const [tab, setTab] = useState<Tab>(() => {
    const wanted = new URLSearchParams(window.location.search).get("tab") as Tab | null;
    if (wanted === ("ai-lab" as Tab)) window.location.replace(`${import.meta.env.BASE_URL}ai-brain`);
    const known: Tab[] = ["overview", "live", "materials", "notes", "papers", "schedule", "results", "documents", "toolkit"];
    return wanted && known.includes(wanted) ? wanted : "overview";
  });
  const [activePaper, setActivePaper] = useState<QuestionPaper | null>(null);
  const [paperSubjectFilter, setPaperSubjectFilter] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<(typeof materialTypes)[number]>("All");
  const [sortBy, setSortBy] = useState<"recent" | "title">("recent");
  const [noteOpen, setNoteOpen] = useState(false);
  const [editNote, setEditNote] = useState<Note | null>(null);
  const [draft, setDraft] = useState({ title: "", content: "", subject: "Database Systems", tags: "" });
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignSaving, setAssignSaving] = useState(false);
  const [assignDraft, setAssignDraft] = useState({ title: "", subject: "Database Systems", deadline: "", priority: "medium" as Assignment["priority"] });
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<StudyMaterial | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadSubject, setUploadSubject] = useState("Database Systems");
  const [aiTool, setAiTool] = useState<string | null>(null);
  const [aiInput, setAiInput] = useState("");
  const [aiProcessing, setAiProcessing] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);

  const filteredMaterials = useMemo(() => {
    let items = studyMaterials.filter((item) => `${item.title} ${item.subject} ${item.type} ${item.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase()));
    if (typeFilter !== "All") items = items.filter((item) => item.type === typeFilter);
    if (sortBy === "title") items = [...items].sort((a, b) => a.title.localeCompare(b.title));
    return items;
  }, [studyMaterials, query, typeFilter, sortBy]);

  const filteredNotes = useMemo(() => notes.filter((n) => `${n.title} ${n.content} ${n.subject}`.toLowerCase().includes(query.toLowerCase())), [notes, query]);

  const focusAssignment = assignments.find((assignment) => assignment.status !== "completed");

  async function submitAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = assignDraft.title.trim();
    if (assignSaving) return;
    if (!title) {
      showToast("Enter an assignment title.");
      return;
    }

    const deadline = assignDraft.deadline ? new Date(assignDraft.deadline) : null;
    if (deadline && Number.isNaN(deadline.getTime())) {
      showToast("Enter a valid deadline.");
      return;
    }

    setAssignSaving(true);
    try {
      const saved = await addAssignment({
        title,
        subject: assignDraft.subject,
        subjectId: subjects.find((subject) => subject.name === assignDraft.subject)?.id ?? "",
        deadline: deadline?.toISOString() ?? "",
        status: "not_started",
        priority: assignDraft.priority,
        progress: 0,
      });
      if (!saved) return;
      setAssignOpen(false);
      setAssignDraft({ title: "", subject: "Database Systems", deadline: "", priority: "medium" });
    } finally {
      setAssignSaving(false);
    }
  }

  async function saveNoteHandler() {
    if (!draft.title.trim()) return;
    const saved = await saveNote({
      id: editNote?.id ?? crypto.randomUUID(),
      title: draft.title,
      content: draft.content,
      subject: draft.subject,
      tags: draft.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      favorite: editNote?.favorite ?? false,
      updatedAt: "Now",
    });
    if (!saved) return;
    setNoteOpen(false);
    setEditNote(null);
    setDraft({ title: "", content: "", subject: "Database Systems", tags: "" });
  }

  function runAiTool(tool: string) {
    if (!aiInput.trim()) return;
    setAiProcessing(true);
    setAiResult(null);
    void sendAiMessage(`${tool}: ${aiInput}`).finally(() => setAiProcessing(false));
    navigate("/ai-brain");
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Home" },
    { id: "notes", label: "Notes" },
    { id: "papers", label: "Exam Papers" },
    { id: "schedule", label: "Timetable" },
    { id: "toolkit", label: "Tools" },
    { id: "materials", label: "Materials" },
    { id: "results", label: "Results" },
    { id: "documents", label: "Documents" },
    { id: "live", label: "Live Feed" },
  ];

  return {
    navigate,
    assignments,
    completeAssignment,
    addAssignment,
    deleteAssignment,
    notes,
    saveNote,
    deleteNote,
    toggleNoteFavorite,
    studyMaterials,
    toggleMaterialFavorite,
    toggleMaterialSaved,
    documents,
    uploadDocument,
    sendAiMessage,
    showToast,
    paperAttempts,
    recordPaperAttempt,
    savedPaperIds,
    togglePaperSaved,
    examReadinessPercentage,
    academicProfile,
    attendanceRecords,
    exams,
    results,
    subjects,
    timetable,
    average,
    dataError,
    reload,
    tab,
    setTab,
    activePaper,
    setActivePaper,
    paperSubjectFilter,
    setPaperSubjectFilter,
    query,
    setQuery,
    typeFilter,
    setTypeFilter,
    sortBy,
    setSortBy,
    noteOpen,
    setNoteOpen,
    editNote,
    setEditNote,
    draft,
    setDraft,
    assignOpen,
    setAssignOpen,
    assignSaving,
    setAssignSaving,
    assignDraft,
    setAssignDraft,
    selectedSubject,
    setSelectedSubject,
    selectedMaterial,
    setSelectedMaterial,
    uploadFile,
    setUploadFile,
    uploadSubject,
    setUploadSubject,
    aiTool,
    setAiTool,
    aiInput,
    setAiInput,
    aiProcessing,
    setAiProcessing,
    aiResult,
    setAiResult,
    filteredMaterials,
    filteredNotes,
    focusAssignment,
    submitAssignment,
    saveNoteHandler,
    runAiTool,
    tabs,
  };
}

export type LearnPage = ReturnType<typeof useLearnPage>;
