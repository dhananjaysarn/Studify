import { Download, FileText, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ACCEPT, MAX_MB, deleteFile, downloadFile, listFiles, sizeLabel, uploadFile, type StoredFile } from "../services/files";
import { api } from "../services/api";

/** Upload -> Save -> Download/Delete, stored in the student's account (MongoDB). Used by every Profile section. */
export default function AttachFiles({ category, label = "Files", hint, accept = ACCEPT, onSaved }: {
  category: string; label?: string; hint?: string; accept?: string; onSaved?: () => void;
}) {
  const [saved, setSaved] = useState<StoredFile[]>([]);
  const [staged, setStaged] = useState<File[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(() => listFiles(category).then(setSaved).catch(() => setMsg("Couldn't load files. Is the backend running?")), [category]);
  useEffect(() => { if (api.isConfigured) void load(); }, [load]);

  function pick(list: FileList | null) {
    const ok: File[] = [];
    Array.from(list ?? []).forEach((f) => { if (f.size > MAX_MB * 1_000_000) setMsg(`${f.name} is over ${MAX_MB} MB.`); else ok.push(f); });
    if (ok.length) { setStaged((s) => [...s, ...ok]); setMsg(""); }
    if (input.current) input.current.value = "";
  }
  async function save() {
    setBusy(true); setMsg("");
    try {
      for (const f of staged) await uploadFile(f, category);
      setStaged([]); setMsg("Saved."); await load(); onSaved?.();
    } catch (e) { setMsg(e instanceof Error ? e.message : "Upload failed."); }
    setBusy(false);
  }

  return (
    <div className="mt-4 rounded-xl border border-dashed border-[var(--color-border)] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-semibold">{label}</p>
        <button type="button" onClick={() => input.current?.click()} className="ml-auto flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs"><Upload size={12} />Choose file</button>
        <input ref={input} type="file" hidden multiple accept={accept} onChange={(e) => pick(e.target.files)} />
      </div>
      {hint && <p className="mt-1 text-[11px] opacity-60">{hint}</p>}
      {staged.length > 0 && (
        <div className="mt-2 space-y-1">
          {staged.map((f, i) => (
            <div key={i} className="flex items-center gap-2 text-xs"><FileText size={12} /><span className="min-w-0 flex-1 truncate">{f.name}</span><span className="opacity-60">{sizeLabel(f.size)}</span>
              <button type="button" aria-label="Remove" onClick={() => setStaged(staged.filter((_, j) => j !== i))}><Trash2 size={12} /></button></div>))}
          <button type="button" disabled={busy} onClick={save} className="rounded-lg bg-[var(--color-primary)] px-3 py-1 text-xs text-white disabled:opacity-50">{busy ? "Saving…" : `Save ${staged.length} file${staged.length > 1 ? "s" : ""}`}</button>
        </div>)}
      {saved.length > 0 && (
        <ul className="mt-2 space-y-1">
          {saved.map((f) => (
            <li key={f.id} className="flex items-center gap-2 text-xs"><FileText size={12} /><span className="min-w-0 flex-1 truncate">{f.name}</span><span className="opacity-60">{sizeLabel(f.size)}</span>
              <button type="button" title="Download" onClick={() => downloadFile(f).catch(() => setMsg("Download failed."))}><Download size={13} /></button>
              <button type="button" title="Delete" className="text-red-500" onClick={() => { if (confirm(`Delete ${f.name}?`)) deleteFile(f.id).then(load).catch(() => setMsg("Delete failed.")); }}><Trash2 size={13} /></button></li>))}
        </ul>)}
      {!api.isConfigured && <p className="mt-1 text-[11px] text-red-500">Backend not connected.</p>}
      {msg && <p role="status" className="mt-1 text-[11px]">{msg}</p>}
    </div>
  );
}
