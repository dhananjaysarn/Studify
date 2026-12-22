import ThemedSelect from "../../components/ui/ThemedSelect";
import { Upload } from "lucide-react";
import Card from "../../components/Card";
import { Badge } from "../../components/ui";
import { type LearnPage } from "./useLearnPage";

export default function DocumentsTab({ pg }: { pg: LearnPage }) {
  const { navigate, saveNote, documents, uploadDocument, sendAiMessage, showToast, subjects, uploadFile, setUploadFile, uploadSubject, setUploadSubject } = pg;
  return (
    <section>
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">DOCUMENT INTELLIGENCE</p>
      <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Upload & analyze</h2>
      <div className="flex flex-col gap-3 sm:flex-row mb-4">
        <input type="file" accept=".txt,.pdf,text/plain,application/pdf" onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)} className="flex-1 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm" />
        <ThemedSelect value={uploadSubject} onChange={(e) => setUploadSubject(e.target.value)} className="w-auto rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm">
          {subjects.map((s) => (
            <option key={s.id}>{s.name}</option>
          ))}
        </ThemedSelect>
        <button
          disabled={!uploadFile}
          onClick={() => {
            if (uploadFile) {
              void uploadDocument(uploadFile, uploadSubject);
              setUploadFile(null);
            }
          }}
        >
          <Upload size={15} />
          Upload
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {documents.map((doc) => (
          <Card key={doc.id} className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-[var(--color-text)]">{doc.name}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {doc.subject} · {doc.uploadedAt}
                </p>
              </div>
              <Badge tone={doc.status === "completed" ? "emerald" : doc.status === "failed" ? "red" : doc.status === "analyzing" ? "amber" : "indigo"}>
                {doc.status === "uploading" ? "Uploading..." : doc.status === "analyzing" ? "Analyzing..." : doc.status === "failed" ? "Failed" : "Completed"}
              </Badge>
            </div>
            {doc.status === "completed" && doc.summary && (
              <div className="mt-4 rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-medium text-[var(--color-text-secondary)]">Summary</p>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{doc.summary}</p>
                {doc.keyPoints && (
                  <ul className="mt-2 space-y-1">
                    {doc.keyPoints.map((p) => (
                      <li key={p} className="text-xs text-[var(--color-text-secondary)]">
                        • {p}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      sendAiMessage(`Generate notes from document ${doc.name} (${doc.subject})`);
                      navigate("/ai-brain");
                    }}
                  >
                    Generate Notes
                  </button>
                  <button
                    onClick={() => {
                      sendAiMessage(`Generate quiz on document ${doc.name} (${doc.subject})`);
                      navigate("/ai-brain");
                    }}
                  >
                    Generate Quiz
                  </button>
                  <button
                    onClick={() => {
                      sendAiMessage(`Generate flashcards for ${doc.name}`);
                      navigate("/ai-brain");
                    }}
                  >
                    Flashcards
                  </button>
                  <button
                    onClick={() => {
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
                    }}
                  >
                    Save Notes
                  </button>
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    </section>
  );
}
