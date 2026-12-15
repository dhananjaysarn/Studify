import ThemedSelect from "../components/ui/ThemedSelect";
import ThemedDateTimePicker from "../components/ui/ThemedDateTimePicker";
import {
  ArrowRight, BookOpen, Brain, Check, FileText, GraduationCap, Heart, Library, Play, Plus, Search,
  Sparkles, Star, StickyNote, Trash2, Upload, X, Clock, Award,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Modal from "../components/Modal";
import { Badge, Button, EmptyState, ProgressBar, SectionHeading } from "../components/ui";
import { useAcademicData } from "../hooks/useAcademicData";
import AcademicSetup from "../components/AcademicSetup";
import SavedMaterial from "../components/SavedMaterial";
import PracticeHistory from "../components/PracticeHistory";
import PaperLibrary from "../components/PaperLibrary";
import PaperSolver from "./learn/PaperSolver";
import LiveLibrary from "../components/LiveLibrary";
import DailyRoutine from "../components/DailyRoutine";
import ResultsTips from "../components/ResultsTips";
import StudentToolkit from "../components/StudentToolkit";
import ExamMode from "../components/ExamMode";
import OfficialSources from "../components/OfficialSources";
import AIStudio from "../components/AIStudio";
import LiveFeed from "../components/LiveFeed";
import { learnFeeds } from "../data/liveFeedDefs";
import { useAppContext } from "../context/AppContext";
import type { Assignment, MaterialType, Note, QuestionPaper, StudyMaterial, Subject } from "../types";

type Tab = "overview" | "live" | "materials" | "notes" | "papers" | "schedule" | "results" | "documents" | "ai-lab" | "toolkit";

const materialTypes: (MaterialType | "All")[] = ["All", "PDF", "Notes", "Video", "Lecture", "Presentation", "Document", "Previous Question Paper", "Reference Link"];

export default function Learn() {
  const navigate = useNavigate();
  const {
    assignments, completeAssignment, addAssignment, deleteAssignment, notes, saveNote, deleteNote,
    toggleNoteFavorite, studyMaterials, toggleMaterialFavorite, toggleMaterialSaved,
    documents, uploadDocument, sendAiMessage, showToast,
    paperAttempts, recordPaperAttempt, savedPaperIds, togglePaperSaved, examReadinessPercentage,
  } = useAppContext();
  const { academicProfile, attendanceRecords, exams, results, subjects, timetable, average, error: dataError, reload } = useAcademicData();

  const [tab, setTab] = useState<Tab>("overview");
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
    let items = studyMaterials.filter((item) =>
      `${item.title} ${item.subject} ${item.type} ${item.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase()),
    );
    if (typeFilter !== "All") items = items.filter((item) => item.type === typeFilter);
    if (sortBy === "title") items = [...items].sort((a, b) => a.title.localeCompare(b.title));
    return items;
  }, [studyMaterials, query, typeFilter, sortBy]);

  const filteredNotes = useMemo(() =>
    notes.filter((n) => `${n.title} ${n.content} ${n.subject}`.toLowerCase().includes(query.toLowerCase())),
  [notes, query]);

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
      tags: draft.tags.split(",").map((t) => t.trim()).filter(Boolean),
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
    { id: "overview", label: "Overview" },
    { id: "live", label: "⚡ Live Feed" },
    { id: "materials", label: "Materials" },
    { id: "notes", label: "Notes" },
    { id: "papers", label: "Exam Papers" },
    { id: "schedule", label: "Schedule" },
    { id: "results", label: "Results" },
    { id: "documents", label: "Documents" },
    { id: "toolkit", label: "Student Toolkit" },
    { id: "ai-lab", label: "AI Study Lab" },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-primary)]">
            Academic Learning OS
          </p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--color-text)] sm:text-4xl lg:text-5xl">
            Focused, intelligent study.
          </h1>
          <p className="text-sm leading-6 text-[var(--color-text-secondary)]">
            {academicProfile.semester ? `Semester ${academicProfile.semester} · ` : ""}{subjects.length} subject{subjects.length === 1 ? "" : "s"}{average !== null ? ` · Average ${average}%` : ""}
          </p>
        </div>
        <Button onClick={() => navigate("/ai-brain")}>
          <Sparkles size={16} /> Open AI Brain
        </Button>
      </section>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-2.5">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`whitespace-nowrap px-3.5 py-2 text-sm font-semibold tracking-normal transition-all ${
              tab === item.id
                ? "text-[var(--color-primary)] border-b-2 border-[var(--color-primary)]"
                : "text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mb-6"><AcademicSetup subjects={subjects} reload={reload} />{dataError && <p role="alert" className="mt-2 text-xs text-red-500">{dataError}</p>}</div>

      {tab === "overview" && (
        <>
          <section className="mb-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[var(--color-primary)] animate-pulse" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-primary-dark)]">Today&apos;s Focus</p>
                </div>
                <h2 className="mt-1.5 text-lg font-semibold leading-snug tracking-tight text-[var(--color-text)] sm:text-xl">{focusAssignment?.title ?? "All caught up!"}</h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--color-text-secondary)]">{focusAssignment?.description ?? "Review your roadmap or explore opportunities."}</p>
              </div>
              {focusAssignment ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Badge tone="indigo">{focusAssignment.progress}% complete</Badge>
                  <Button onClick={() => navigate("/learn")}>
                    Continue <ArrowRight size={15} />
                  </Button>
                </div>
              ) : null}
            </div>
          </section>

          <section className="grid grid-cols-2 gap-4 xl:grid-cols-4 mb-6">
            {[
              ["Attendance", `${academicProfile.overallAttendance}%`, `Target: ${academicProfile.attendanceTarget}%`],
              ["Assignments", `${assignments.filter((a) => a.status !== "completed").length}`, "Need attention"],
              ["Upcoming exams", `${exams.length}`, "Start revision"],
              ["Average marks", average !== null ? `${average}%` : "–", average !== null ? "From your results" : "Add results below"],
            ].map(([label, value, note]) => (
              <Card key={label} className="p-4">
                <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--color-text)]">{value}</p>
                <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{note}</p>
              </Card>
            ))}
          </section>

          {academicProfile.alerts.length > 0 && (
            <section className="mb-6">
              <div className="p-4 border-amber-100 bg-amber-50/40">
                <p className="text-xs font-semibold text-amber-800">Academic Alerts</p>
                <ul className="mt-2 space-y-1">{academicProfile.alerts.map((a) => <li key={a} className="text-xs text-amber-700">• {a}</li>)}</ul>
              </div>
            </section>
          )}

          <section>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">SUBJECT WORKSPACE</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">This semester</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 mb-8">
              {subjects.map((subject) => (
                <Card key={subject.id} className="p-5 cursor-pointer transition" onClick={() => setSelectedSubject(subject)}>
                  <div className="flex items-start justify-between">
                    <div className="flex h-8 w-8 items-center justify-center text-emerald-600"><BookOpen size={18} /></div>
                    <span className="text-xs text-[var(--color-text-muted)]">{subject.code}</span>
                  </div>
                  <h2 className="mt-4 font-semibold text-[var(--color-text)]">{subject.name}</h2>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{subject.faculty} · {subject.currentTopic}</p>
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs"><span className="text-[var(--color-text-muted)]">Syllabus</span><span className="font-medium text-[var(--color-text-secondary)]">{subject.progress}%</span></div>
                    <ProgressBar value={subject.progress} />
                  </div>
                  <div className="mt-5 flex justify-between border-t border-[var(--color-border-soft)] pt-3 text-xs">
                    <span className="text-[var(--color-text-muted)]">Attendance</span>
                    <span className={subject.attendance < 75 ? "font-semibold text-amber-600" : "font-semibold text-emerald-600"}>{subject.attendance}%</span>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <section>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">ATTENDANCE</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Subject-wise breakdown</h2>
            <div className="grid gap-3 md:grid-cols-2 mb-8">
              {attendanceRecords.map((rec) => (
                <Card key={rec.subjectId} className={`p-4 ${rec.warning ? "border-amber-200" : ""}`}>
                  <div className="flex justify-between"><span className="text-sm font-medium text-[var(--color-text)]">{rec.subject}</span><span className={`text-sm font-semibold ${rec.warning ? "text-amber-600" : "text-emerald-600"}`}>{rec.percentage}%</span></div>
                  <ProgressBar value={rec.percentage} tone={rec.warning ? "amber" : "emerald"} />
                  <p className="mt-2 text-xs text-[var(--color-text-secondary)]">{rec.attended}/{rec.total} classes · {rec.warning ? `${rec.classesRequired} more required` : "On track"}</p>
                </Card>
              ))}
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-2 mb-8">
            <div>
              <div className="flex items-center justify-between pb-4">
                <div><p className="text-xs text-[var(--color-text-muted)]">ASSIGNMENTS</p><h2 className="mt-1 font-semibold text-[var(--color-text)]">Deadlines</h2></div>
                <button type="button" onClick={() => setAssignOpen(true)}><Plus size={14} />Add</button>
              </div>
              {assignments.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-3 border-b border-[var(--color-border-soft)] last:border-0">
                  <button type="button" onClick={() => completeAssignment(item.id)} aria-label="Mark complete"
                    className={`flex h-6 w-6 items-center justify-center rounded-full border ${item.status === "completed" ? "border-emerald-500 bg-emerald-500 text-white" : "border-[var(--color-border)]"}`}>
                    {item.status === "completed" && <Check size={14} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium ${item.status === "completed" ? "text-[var(--color-text-muted)] line-through" : "text-[var(--color-text)]"}`}>{item.title}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{item.subject} · {item.deadline || "No deadline"}</p>
                  </div>
                  <Badge tone={item.priority === "high" ? "amber" : "slate"}>{item.priority}</Badge>
                  <button type="button" aria-label={`Delete ${item.title}`} onClick={() => { if (confirm(`Delete ${item.title}?`)) void deleteAssignment(item.id); }} className="rounded-md p-1 text-[var(--color-text-muted)] hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">UPCOMING EXAMS</p>
              <h2 className="mt-1 font-semibold text-[var(--color-text)]">Preparation tracker</h2>
              <div className="mt-4 space-y-4">
                {exams.map((item) => (
                  <div key={item.id} className="py-3 border-b border-[var(--color-border-soft)] last:border-0">
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-medium text-[var(--color-text)]">{item.subject}</span>
                      <span className="text-xs text-[var(--color-text-muted)]">{item.date}, {item.time}</span>
                    </div>
                    <ProgressBar value={item.progress} tone="amber" />
                    <div className="mt-2 flex items-center justify-between">
                      <p className="text-xs text-[var(--color-text-secondary)]">{item.type} · {item.syllabus.join(", ")}</p>
                      <button
                        type="button"
                        onClick={() => {
                          sendAiMessage(`Help me prepare for my ${item.subject} ${item.type} exam covering: ${item.syllabus.join(", ")}`);
                          navigate("/ai-brain");
                        }}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                      >
                        Prepare with AI →
                      </button>
                    </div>
                  </div>
                ))}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-soft)] pt-3">
                  <button type="button" onClick={() => setTab("papers")} className="text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary)] flex items-center gap-1">
                    <Play size={12} /> Practice Question Papers →
                  </button>
                  <button type="button" onClick={() => { sendAiMessage("Create an exam preparation revision plan for upcoming mid-term exams"); navigate("/ai-brain"); }} className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline">
                    AI Revision plan →
                  </button>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {tab === "materials" && (
        <section>
          <LiveLibrary mode="materials" />
          <OfficialSources group="material" />
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">STUDY MATERIAL LIBRARY</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Materials, lectures & references</h2>
          <div className="flex flex-col gap-3 sm:flex-row mb-4">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search materials..." className="w-full pl-9 outline-none" />
            </div>
            <ThemedSelect value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className="w-auto rounded-xl border border-[var(--color-border)] px-3 py-2 text-xs outline-none" aria-label="Filter by type">
              {materialTypes.map((t) => <option key={t}>{t}</option>)}
            </ThemedSelect>
            <ThemedSelect value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="w-auto rounded-xl border border-[var(--color-border)] px-3 py-2 text-xs outline-none" aria-label="Sort">
              <option value="recent">Recent</option>
              <option value="title">Title</option>
            </ThemedSelect>
          </div>
          <div className="mt-3 flex gap-2">
            <Badge tone="indigo">{studyMaterials.filter((m) => m.favorite).length} favorites</Badge>
            <Badge tone="emerald">{studyMaterials.filter((m) => m.saved).length} saved</Badge>
          </div>
          {filteredMaterials.length ? (
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredMaterials.map((item) => (
                <Card key={item.id} className="p-5">
                  <div className="flex justify-between">
                    <Library size={19} className="text-indigo-600" />
                    <div className="flex gap-1">
                      <button type="button" onClick={() => toggleMaterialFavorite(item.id)} aria-label="Favorite" className={item.favorite ? "text-red-500 hover:text-red-600" : "text-[var(--color-text-muted)] hover:text-red-600"}><Heart size={16} fill={item.favorite ? "currentColor" : "none"} /></button>
                      <button type="button" onClick={() => toggleMaterialSaved(item.id)} aria-label="Save" className={item.saved ? "text-indigo-600 hover:text-indigo-600" : "text-[var(--color-text-muted)] hover:text-indigo-600"}><Star size={16} fill={item.saved ? "currentColor" : "none"} /></button>
                    </div>
                  </div>
                  <Badge tone="slate">{item.type}</Badge>
                  <h2 className="mt-2 font-semibold text-[var(--color-text)]">{item.title}</h2>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--color-text-secondary)]">{item.description}</p>
                  <p className="mt-2 text-xs text-[var(--color-text-muted)]">{item.subject} · {item.source} · {item.date}{item.size ? ` · ${item.size}` : ""}{item.duration ? ` · ${item.duration}` : ""}</p>
                  <div className="mt-3 flex flex-wrap gap-1">{item.tags.map((t) => <Badge key={t} tone="indigo">{t}</Badge>)}</div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button onClick={() => setSelectedMaterial(item)}>Open</Button>
                    <Button onClick={() => { sendAiMessage(`Summarize: ${item.title} (${item.subject})`); navigate("/ai-brain"); }}>Summarize</Button>
                    <Button onClick={() => { sendAiMessage(`Generate study notes for: ${item.title} (${item.subject})`); navigate("/ai-brain"); }}>Notes</Button>
                    <Button onClick={() => { sendAiMessage(`Generate quiz on: ${item.title}`); navigate("/ai-brain"); }}>Quiz</Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : <div className="mt-4"><EmptyState title="No materials found" description="Try a different search or filter." /></div>}
        </section>
      )}

      {tab === "notes" && (
        <section>
          <LiveLibrary mode="notes" />
          <SavedMaterial />
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">NOTES</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Your study notes</h2>
          <div className="flex gap-2 mb-4">
            <button onClick={() => { setEditNote(null); setDraft({ title: "", content: "", subject: "Database Systems", tags: "" }); setNoteOpen(true); }}><Plus size={14} />New note</button>
          </div>
          <div className="flex-1 max-w-md relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes..." className="w-full pl-9 outline-none" />
          </div>
          {filteredNotes.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredNotes.map((note) => (
                <Card key={note.id} className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-indigo-600"><StickyNote size={17} /><span className="text-xs font-medium">{note.subject}</span></div>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => toggleNoteFavorite(note.id)} className={note.favorite ? "text-amber-500 hover:text-amber-600" : "text-[var(--color-text-muted)] hover:text-indigo-600"} aria-label="Favorite"><Star size={16} fill={note.favorite ? "currentColor" : "none"} /></button>
                      <button type="button" onClick={() => { setEditNote(note); setDraft({ title: note.title, content: note.content, subject: note.subject, tags: note.tags.join(", ") }); setNoteOpen(true); }} className="text-[var(--color-text-muted)] hover:text-indigo-600" aria-label="Edit"><FileText size={16} /></button>
                      <button type="button" onClick={() => deleteNote(note.id)} className="text-[var(--color-text-muted)] hover:text-red-600" aria-label="Delete"><Trash2 size={16} /></button>
                    </div>
                  </div>
                  <h2 className="mt-3 font-semibold text-[var(--color-text)]">{note.title}</h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-5 text-[var(--color-text-secondary)]">{note.content}</p>
                  <div className="mt-3 flex flex-wrap gap-1">{note.tags.map((t) => <Badge key={t}>{t}</Badge>)}</div>
                  <p className="mt-4 text-xs text-[var(--color-text-muted)]">Updated {note.updatedAt}</p>
                </Card>
              ))}
            </div>
          ) : <EmptyState title="No notes yet" description="Create your first study note." action={<button onClick={() => setNoteOpen(true)}>Create note</button>} />}
        </section>
      )}

      {tab === "papers" && (
        <section className="space-y-6">
          <PaperLibrary />
          <ExamMode />
          <OfficialSources group="papers" />
        </section>
      )}

      {tab === "schedule" && (
        <section>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">TIMETABLE</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Your daily routine</h2>
          <div className="mb-4"><DailyRoutine /></div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {timetable.map((item) => (
              <Card key={item.id} className="p-5">
                <p className="text-xs font-semibold text-indigo-600">{item.day} · {item.time}</p>
                <h2 className="mt-2 font-semibold text-[var(--color-text)]">{item.subject}</h2>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{item.room} · {item.faculty}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      {tab === "results" && (
        <section className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
          <Card className="p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">SEMESTER RESULTS</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Academic performance</h2>
            {results.map((item) => (
              <div key={item.id} className="flex justify-between py-3 text-sm border-b border-[var(--color-border-soft)] last:border-0">
                <span className="font-medium text-[var(--color-text-secondary)]">{item.subject}</span>
                <span>{item.marks}% · <strong className="text-emerald-600">{item.grade}</strong> · Sem {item.semester}</span>
              </div>
            ))}
            <p className="mt-4 text-sm text-[var(--color-text-secondary)]">Average: <strong>{average !== null ? `${average}%` : "–"}</strong></p>
          </Card>
          <Card className="p-5">
            <p className="text-xs text-[var(--color-text-muted)]">PERFORMANCE INSIGHT</p>
            <h2 className="mt-1 font-semibold text-[var(--color-text)]">Strongest: Database Systems (84%)</h2>
            <p className="mt-3 text-sm leading-5 text-[var(--color-text-secondary)]">Weakest: Software Testing (72%). Give OS two extra sessions before the Sep 8 exam.</p>
          </Card>
          <ResultsTips results={results} />
          <PracticeHistory />
        </section>
      )}

      {tab === "documents" && (
        <section>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">DOCUMENT INTELLIGENCE</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Upload & analyze</h2>
          <div className="flex flex-col gap-3 sm:flex-row mb-4">
            <input type="file" accept=".txt,.pdf,text/plain,application/pdf" onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)} className="flex-1 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm" />
            <ThemedSelect value={uploadSubject} onChange={(e) => setUploadSubject(e.target.value)} className="w-auto rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm">
              {subjects.map((s) => <option key={s.id}>{s.name}</option>)}
            </ThemedSelect>
            <button disabled={!uploadFile} onClick={() => { if (uploadFile) { void uploadDocument(uploadFile, uploadSubject); setUploadFile(null); } }}><Upload size={15} />Upload</button>
          </div>
          <div className="mt-4 space-y-3">
            {documents.map((doc) => (
              <Card key={doc.id} className="p-5">
                <div className="flex items-center justify-between">
                  <div><p className="font-medium text-[var(--color-text)]">{doc.name}</p><p className="text-xs text-[var(--color-text-muted)]">{doc.subject} · {doc.uploadedAt}</p></div>
                  <Badge tone={doc.status === "completed" ? "emerald" : doc.status === "failed" ? "red" : doc.status === "analyzing" ? "amber" : "indigo"}>
                    {doc.status === "uploading" ? "Uploading..." : doc.status === "analyzing" ? "Analyzing..." : doc.status === "failed" ? "Failed" : "Completed"}
                  </Badge>
                </div>
                {doc.status === "completed" && doc.summary && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-[var(--color-text-secondary)]">Summary</p>
                    <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{doc.summary}</p>
                    {doc.keyPoints && <ul className="mt-2 space-y-1">{doc.keyPoints.map((p) => <li key={p} className="text-xs text-[var(--color-text-secondary)]">• {p}</li>)}</ul>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button onClick={() => { sendAiMessage(`Generate notes from document ${doc.name} (${doc.subject})`); navigate("/ai-brain"); }}>Generate Notes</button>
                      <button onClick={() => { sendAiMessage(`Generate quiz on document ${doc.name} (${doc.subject})`); navigate("/ai-brain"); }}>Generate Quiz</button>
                      <button onClick={() => { sendAiMessage(`Generate flashcards for ${doc.name}`); navigate("/ai-brain"); }}>Flashcards</button>
                      <button onClick={() => {
                        saveNote({
                          id: crypto.randomUUID(),
                          title: `${doc.name} Summary`,
                          content: `${doc.summary}\n\nKey Points:\n${doc.keyPoints?.map((p) => `• ${p}`).join("\n") || ""}`,
                          subject: doc.subject,
                          tags: ["Document", "AI-Generated"],
                          favorite: false,
                          updatedAt: "Just now",
                        });
                        showToast("Document notes saved to Notes!");
                      }}>Save Notes</button>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}

      {tab === "live" && <LiveFeed feeds={learnFeeds(subjects.map((x) => x.name))} />}

      {tab === "toolkit" && <StudentToolkit />}

      {tab === "ai-lab" && (
        <section>
          <AIStudio mode="study" />
          <LiveLibrary mode="lab" />
          <SavedMaterial />
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">AI STUDY LAB</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Intelligent study tools</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-4">
            {[
              { id: "doubt", label: "Doubt Solver", icon: Brain },
              { id: "explain", label: "Topic Explainer", icon: BookOpen },
              { id: "summarize", label: "Summarizer", icon: FileText },
              { id: "notes", label: "Notes Generator", icon: StickyNote },
              { id: "flashcards", label: "Flashcard Generator", icon: Library },
              { id: "quiz", label: "Quiz Generator", icon: GraduationCap },
            ].map((tool) => (
              <Card key={tool.id} className={`cursor-pointer p-4 transition ${aiTool === tool.id ? "border-indigo-300 bg-indigo-50/50" : "hover:shadow-md"}`} onClick={() => setAiTool(tool.id)}>
                <tool.icon size={20} className="text-indigo-600" />
                <p className="mt-2 font-medium text-[var(--color-text)]">{tool.label}</p>
              </Card>
            ))}
          </div>
          {aiTool && (
            <Card className="mt-4 p-5">
              <p className="text-sm font-medium text-[var(--color-text)] capitalize">{aiTool.replace("-", " ")}</p>
              <textarea value={aiInput} onChange={(e) => setAiInput(e.target.value)} placeholder={aiTool === "doubt" ? "What is deadlock in OS?" : "Enter topic or material..."} className="mt-3 min-h-24 w-full rounded-lg border border-[var(--color-border)] p-3 text-sm" />
              <Button className="mt-3" onClick={() => runAiTool(aiTool)} disabled={aiProcessing}>
                {aiProcessing ? "Generating..." : "Generate"}
              </Button>
              {aiResult && <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm text-[var(--color-text-secondary)]">{aiResult}</pre>}
            </Card>
          )}
        </section>
      )}

      {/* Subject Detail Modal */}
      <Modal open={Boolean(selectedSubject)} onClose={() => setSelectedSubject(null)} title={selectedSubject?.name ?? ""}>
        {selectedSubject && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-secondary)]">{selectedSubject.faculty} · Code: {selectedSubject.code}</p>
            <div><p className="text-xs text-[var(--color-text-muted)]">Current Topic</p><p className="font-medium">{selectedSubject.currentTopic}</p></div>
            <div><p className="text-xs text-[var(--color-text-muted)]">Next Action</p><p className="font-medium">{selectedSubject.nextAction}</p></div>
            <ProgressBar value={selectedSubject.progress} />
            <p className="text-xs text-[var(--color-text-secondary)]">Syllabus: {selectedSubject.syllabusCompleted}/{selectedSubject.syllabusTotal} units</p>
            <div className="flex gap-2">
              <button onClick={() => { setTab("materials"); setQuery(selectedSubject.name); setSelectedSubject(null); }}>View Materials</button>
              <button onClick={() => { sendAiMessage(`Explain ${selectedSubject.currentTopic} in ${selectedSubject.name}`); navigate("/ai-brain"); setSelectedSubject(null); }}>Ask AI</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Material Detail Modal */}
      <Modal open={Boolean(selectedMaterial)} onClose={() => setSelectedMaterial(null)} title={selectedMaterial?.title ?? ""} description={selectedMaterial?.type}>
        {selectedMaterial && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-secondary)]">{selectedMaterial.description}</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-[var(--color-text-muted)]">Subject</p><p>{selectedMaterial.subject}</p></div>
              <div><p className="text-xs text-[var(--color-text-muted)]">Source</p><p>{selectedMaterial.source}</p></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => showToast(`Opening ${selectedMaterial.title}`)}>Open</button>
              <button onClick={() => toggleMaterialSaved(selectedMaterial.id)}>{selectedMaterial.saved ? "Unsave" : "Save"}</button>
              <button onClick={() => { setSelectedMaterial(null); sendAiMessage(`Summarize: ${selectedMaterial.title} (${selectedMaterial.subject})`); navigate("/ai-brain"); }}>Summarize</button>
              <button onClick={() => { setSelectedMaterial(null); sendAiMessage(`Generate quiz on: ${selectedMaterial.title}`); navigate("/ai-brain"); }}>Generate Quiz</button>
              <button onClick={() => { setSelectedMaterial(null); sendAiMessage(`Generate flashcards for: ${selectedMaterial.title}`); navigate("/ai-brain"); }}>Flashcards</button>
              <button onClick={() => {
                saveNote({
                  id: crypto.randomUUID(),
                  title: `${selectedMaterial.title} - Key Notes`,
                  content: `Study notes extracted from ${selectedMaterial.title} (${selectedMaterial.subject}):\n\n• Core concept overview\n• Detailed breakdown of principles and examples\n• Exam-oriented questions and revision checklist.`,
                  subject: selectedMaterial.subject,
                  tags: selectedMaterial.tags,
                  favorite: false,
                  updatedAt: "Just now",
                });
                showToast("Notes created and saved!");
              }}>Save as Note</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Note Editor Modal */}
      <Modal open={noteOpen} onClose={() => { setNoteOpen(false); setEditNote(null); }} title={editNote ? "Edit note" : "Create note"}>
        <div className="space-y-3">
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Note title" className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2" />
          <ThemedSelect value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2">
            {subjects.map((s) => <option key={s.id}>{s.name}</option>)}
          </ThemedSelect>
          <textarea value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} placeholder="Write your notes..." className="min-h-32 w-full rounded-lg border border-[var(--color-border)] px-3 py-2" />
          <input value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} placeholder="Tags (comma separated)" className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2" />
          <button onClick={() => void saveNoteHandler()}>Save note</button>
        </div>
      </Modal>

      {/* Add Assignment Modal */}
      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Add assignment">
        <form className="space-y-3" onSubmit={(event) => void submitAssignment(event)}>
          <input required aria-label="Assignment title" value={assignDraft.title} onChange={(e) => setAssignDraft({ ...assignDraft, title: e.target.value })} placeholder="Assignment title" className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2" />
          <ThemedSelect value={assignDraft.subject} onChange={(e) => setAssignDraft({ ...assignDraft, subject: e.target.value })} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2">
            {subjects.map((s) => <option key={s.id}>{s.name}</option>)}
          </ThemedSelect>
          <ThemedDateTimePicker type="datetime-local" aria-label="Deadline (optional)" value={assignDraft.deadline} onChange={(deadline) => setAssignDraft({ ...assignDraft, deadline })} />
          <button type="submit" disabled={assignSaving}>{assignSaving ? "Saving..." : "Add assignment"}</button>
        </form>
      </Modal>

      {/* Interactive Question Paper Solver */}
      {activePaper && (
        <PaperSolver
          paper={activePaper}
          onClose={() => setActivePaper(null)}
          onRecordAttempt={(attempt) => {
            recordPaperAttempt(attempt);
            showToast("Exam attempt evaluated and recorded!");
          }}
          onAskAi={(prompt) => {
            sendAiMessage(prompt);
            navigate("/ai-brain");
          }}
        />
      )}
    </div>
  );
}
