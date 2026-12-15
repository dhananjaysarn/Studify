import { Download, FileText, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_FILE_MB, errorText, fileSizeText, teamApi, type ProjectFile, type TeamProject } from "../../services/teamwork";

export default function FilesTab({ project }: { project: TeamProject }) {
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try { setFiles(await teamApi.files(project.id)); setError(""); } catch (e) { setError(errorText(e)); }
  }, [project.id]);
  useEffect(() => { void load(); }, [load]);

  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_FILE_MB * 1024 * 1024) { setError(`Files can be at most ${MAX_FILE_MB} MB.`); return; }
    setBusy(true); setError("");
    try { await teamApi.uploadFile(project.id, file); await load(); } catch (e) { setError(errorText(e)); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  }
  async function act(action: () => Promise<unknown>) {
    try { setError(""); await action(); await load(); } catch (e) { setError(errorText(e)); }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--color-primary)] px-3 py-2 text-sm font-medium text-white focus-within:ring-2">
          <Upload size={14} aria-hidden="true" />{busy ? "Uploading…" : "Upload a file"}
          <input ref={input} type="file" aria-label="Upload a file" className="sr-only" disabled={busy} onChange={(e) => void upload(e.target.files?.[0])} accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.txt,.md,.csv,.doc,.docx,.ppt,.pptx,.xls,.xlsx" />
        </label>
        <p className="text-xs opacity-70">PDF, images, Office files, text or CSV. Max {MAX_FILE_MB} MB each. Everyone on the project can download.</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">{error}</p>}
      {files.length === 0 && <p className="rounded-xl border border-dashed p-4 text-sm opacity-70">No files yet. Share your spec, designs or pitch deck.</p>}
      <ul className="space-y-2" aria-label="Project files">
        {files.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--color-border)] p-3 text-sm">
            <FileText size={14} aria-hidden="true" /><span className="font-medium">{f.name}</span>
            <span className="text-[11px] opacity-60">{fileSizeText(f.size)} · {f.uploaded_by_name}</span>
            <button type="button" aria-label={`Download ${f.name}`} className="ml-auto rounded-lg border px-2.5 py-1 text-xs" onClick={() => void act(() => teamApi.downloadFile(f))}><Download size={12} className="mr-1 inline" aria-hidden="true" />Download</button>
            {f.can_delete && <button type="button" aria-label={`Delete ${f.name}`} className="text-red-500" onClick={() => { if (confirm(`Delete "${f.name}"?`)) void act(() => teamApi.deleteFile(f.id)); }}><Trash2 size={14} aria-hidden="true" /></button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
