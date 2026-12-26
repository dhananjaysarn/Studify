import { NotesMaker } from "../../components/StudyExtras";
import { FileText, Plus, Search, Star, StickyNote, Trash2 } from "lucide-react";
import Card from "../../components/Card";
import { Badge, EmptyState } from "../../components/ui";
import SavedMaterial from "../../components/SavedMaterial";
import { useState } from "react";
import { type LearnPage } from "./useLearnPage";

export default function NotesTab({ pg }: { pg: LearnPage }) {
  const { deleteNote, toggleNoteFavorite, query, setQuery, setNoteOpen, setEditNote, setDraft, filteredNotes } = pg;
  const [view, setView] = useState<"mine" | "saved">("mine");
  const toggle = (
    <div className="mb-4 flex gap-2">
      {([["mine", "My notes"], ["saved", "Saved from AI & library"]] as const).map(([id, label]) => (
        <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
          className={`rounded-full border px-4 py-1.5 text-sm ${view === id ? "bg-[var(--color-primary)] text-white" : ""}`}>{label}</button>
      ))}
    </div>
  );
  if (view === "saved") return <section>{toggle}<SavedMaterial /></section>;
  return (
    <section>
      {toggle}
      <NotesMaker />
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">NOTES</p>
      <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Your study notes</h2>
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => {
            setEditNote(null);
            setDraft({ title: "", content: "", subject: "Database Systems", tags: "" });
            setNoteOpen(true);
          }}
        >
          <Plus size={14} />
          New note
        </button>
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
                <div className="flex items-center gap-2 text-indigo-600">
                  <StickyNote size={17} />
                  <span className="text-xs font-medium">{note.subject}</span>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => toggleNoteFavorite(note.id)}
                    className={note.favorite ? "text-amber-500 hover:text-amber-600" : "text-[var(--color-text-muted)] hover:text-indigo-600"}
                    aria-label="Favorite"
                  >
                    <Star size={16} fill={note.favorite ? "currentColor" : "none"} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditNote(note);
                      setDraft({ title: note.title, content: note.content, subject: note.subject, tags: note.tags.join(", ") });
                      setNoteOpen(true);
                    }}
                    className="text-[var(--color-text-muted)] hover:text-indigo-600"
                    aria-label="Edit"
                  >
                    <FileText size={16} />
                  </button>
                  <button type="button" onClick={() => deleteNote(note.id)} className="text-[var(--color-text-muted)] hover:text-red-600" aria-label="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <h2 className="mt-3 font-semibold text-[var(--color-text)]">{note.title}</h2>
              <p className="mt-2 line-clamp-3 text-sm leading-5 text-[var(--color-text-secondary)]">{note.content}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {note.tags.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>
              <p className="mt-4 text-xs text-[var(--color-text-muted)]">Updated {note.updatedAt}</p>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No notes yet" description="Create your first study note." action={<button onClick={() => setNoteOpen(true)}>Create note</button>} />
      )}
    </section>
  );
}
