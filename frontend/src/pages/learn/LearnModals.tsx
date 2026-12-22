import ThemedSelect from "../../components/ui/ThemedSelect";
import ThemedDateTimePicker from "../../components/ui/ThemedDateTimePicker";
import Modal from "../../components/Modal";
import { ProgressBar } from "../../components/ui";
import { type LearnPage } from "./useLearnPage";

export default function LearnModals({ pg }: { pg: LearnPage }) {
  const {
    navigate,
    saveNote,
    toggleMaterialSaved,
    sendAiMessage,
    showToast,
    subjects,
    setTab,
    setQuery,
    noteOpen,
    setNoteOpen,
    editNote,
    setEditNote,
    draft,
    setDraft,
    assignOpen,
    setAssignOpen,
    assignSaving,
    assignDraft,
    setAssignDraft,
    selectedSubject,
    setSelectedSubject,
    selectedMaterial,
    setSelectedMaterial,
    submitAssignment,
    saveNoteHandler,
  } = pg;
  return (
    <>
      {/* Subject Detail Modal */}
      <Modal open={Boolean(selectedSubject)} onClose={() => setSelectedSubject(null)} title={selectedSubject?.name ?? ""}>
        {selectedSubject && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-secondary)]">
              {selectedSubject.faculty} · Code: {selectedSubject.code}
            </p>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Current Topic</p>
              <p className="font-medium">{selectedSubject.currentTopic}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Next Action</p>
              <p className="font-medium">{selectedSubject.nextAction}</p>
            </div>
            <ProgressBar value={selectedSubject.progress} />
            <p className="text-xs text-[var(--color-text-secondary)]">
              Syllabus: {selectedSubject.syllabusCompleted}/{selectedSubject.syllabusTotal} units
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setTab("materials");
                  setQuery(selectedSubject.name);
                  setSelectedSubject(null);
                }}
              >
                View Materials
              </button>
              <button
                onClick={() => {
                  sendAiMessage(`Explain ${selectedSubject.currentTopic} in ${selectedSubject.name}`);
                  navigate("/ai-brain");
                  setSelectedSubject(null);
                }}
              >
                Ask AI
              </button>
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
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Subject</p>
                <p>{selectedMaterial.subject}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Source</p>
                <p>{selectedMaterial.source}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => showToast(`Opening ${selectedMaterial.title}`)}>Open</button>
              <button onClick={() => toggleMaterialSaved(selectedMaterial.id)}>{selectedMaterial.saved ? "Unsave" : "Save"}</button>
              <button
                onClick={() => {
                  setSelectedMaterial(null);
                  sendAiMessage(`Summarize: ${selectedMaterial.title} (${selectedMaterial.subject})`);
                  navigate("/ai-brain");
                }}
              >
                Summarize
              </button>
              <button
                onClick={() => {
                  setSelectedMaterial(null);
                  sendAiMessage(`Generate quiz on: ${selectedMaterial.title}`);
                  navigate("/ai-brain");
                }}
              >
                Generate Quiz
              </button>
              <button
                onClick={() => {
                  setSelectedMaterial(null);
                  sendAiMessage(`Generate flashcards for: ${selectedMaterial.title}`);
                  navigate("/ai-brain");
                }}
              >
                Flashcards
              </button>
              <button
                onClick={() => {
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
                }}
              >
                Save as Note
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Note Editor Modal */}
      <Modal
        open={noteOpen}
        onClose={() => {
          setNoteOpen(false);
          setEditNote(null);
        }}
        title={editNote ? "Edit note" : "Create note"}
      >
        <div className="space-y-3">
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Note title" className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2" />
          <ThemedSelect value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2">
            {subjects.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </ThemedSelect>
          <textarea
            value={draft.content}
            onChange={(e) => setDraft({ ...draft, content: e.target.value })}
            placeholder="Write your notes..."
            className="min-h-32 w-full rounded-lg border border-[var(--color-border)] px-3 py-2"
          />
          <input value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} placeholder="Tags (comma separated)" className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2" />
          <button onClick={() => void saveNoteHandler()}>Save note</button>
        </div>
      </Modal>

      {/* Add Assignment Modal */}
      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Add assignment">
        <form className="space-y-3" onSubmit={(event) => void submitAssignment(event)}>
          <input
            required
            aria-label="Assignment title"
            value={assignDraft.title}
            onChange={(e) => setAssignDraft({ ...assignDraft, title: e.target.value })}
            placeholder="Assignment title"
            className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2"
          />
          <ThemedSelect value={assignDraft.subject} onChange={(e) => setAssignDraft({ ...assignDraft, subject: e.target.value })} className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2">
            {subjects.map((s) => (
              <option key={s.id}>{s.name}</option>
            ))}
          </ThemedSelect>
          <ThemedDateTimePicker type="datetime-local" aria-label="Deadline (optional)" value={assignDraft.deadline} onChange={(deadline) => setAssignDraft({ ...assignDraft, deadline })} />
          <button type="submit" disabled={assignSaving}>
            {assignSaving ? "Saving..." : "Add assignment"}
          </button>
        </form>
      </Modal>
    </>
  );
}
