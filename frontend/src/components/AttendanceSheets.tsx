import { Download, Eye, FileSpreadsheet, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";
import { deleteFile, downloadFile, listFiles, parseCsv, sizeLabel, type StoredFile } from "../services/files";

type Preview = { file: StoredFile; kind: "csv" | "image" | "pdf" | "other"; rows?: string[][]; url?: string };

/** Attendance sheets uploaded in Profile. Shown inside Learn: view, download, and import CSV rows into the tracker. */
export default function AttendanceSheets({ onImported }: { onImported?: () => void }) {
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [view, setView] = useState<Preview | null>(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => listFiles("attendance").then(setFiles).catch(() => undefined), []);
  useEffect(() => { if (api.isConfigured) void load(); }, [load]);
  useEffect(() => () => { if (view?.url) URL.revokeObjectURL(view.url); }, [view]);

  async function open(file: StoredFile) {
    setMsg("");
    try {
      const blob = await api.blob(`/files/${file.id}/`);
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (ext === "csv" || ext === "txt") setView({ file, kind: "csv", rows: parseCsv(await blob.text()) });
      else if (file.content_type.startsWith("image/")) setView({ file, kind: "image", url: URL.createObjectURL(blob) });
      else if (ext === "pdf") setView({ file, kind: "pdf", url: URL.createObjectURL(blob) });
      else { setView({ file, kind: "other" }); }
    } catch { setMsg("Couldn't open that file."); }
  }

  async function importRows(rows: string[][]) {
    const head = rows[0].map((h) => h.toLowerCase());
    const col = (re: RegExp) => head.findIndex((h) => re.test(h));
    const [s, a, t] = [col(/subject|course|name/), col(/attend|present/), col(/total|held|conduct/)];
    if (s < 0 || a < 0 || t < 0) return setMsg("CSV needs columns named Subject, Attended and Total to import.");
    let n = 0;
    for (const r of rows.slice(1)) {
      const attended = Number(r[a]), total = Number(r[t]);
      if (!r[s]?.trim() || !Number.isFinite(attended) || !Number.isFinite(total) || total <= 0 || attended > total) continue;
      try { await api.post("/toolkit/attendance/", { name: r[s].trim(), attended, total, target_percent: 75 }); n++; } catch { /* skip bad row */ }
    }
    setMsg(`${n} subject${n === 1 ? "" : "s"} imported into your attendance tracker.`); onImported?.();
  }

  if (!api.isConfigured) return null;
  return (
    <div className="rounded-2xl border border-[var(--color-border)] p-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><FileSpreadsheet size={15} />My attendance sheets</p>
      <p className="text-xs opacity-70">Upload sheets in Profile → Attendance. They appear here to view, download or import.</p>
      {files.length === 0 && <p className="mt-2 text-xs opacity-70">No attendance sheet uploaded yet.</p>}
      <ul className="mt-2 space-y-1">
        {files.map((f) => (
          <li key={f.id} className="flex items-center gap-2 text-xs"><span className="min-w-0 flex-1 truncate">{f.name} <span className="opacity-60">· {sizeLabel(f.size)}</span></span>
            <button type="button" title="View" onClick={() => open(f)}><Eye size={14} /></button>
            <button type="button" title="Download" onClick={() => downloadFile(f).catch(() => setMsg("Download failed."))}><Download size={14} /></button>
            <button type="button" title="Delete" className="text-red-500" onClick={() => { if (confirm(`Delete ${f.name}?`)) deleteFile(f.id).then(() => { setView(null); return load(); }); }}><Trash2 size={14} /></button></li>))}
      </ul>
      {view && (
        <div className="mt-3 rounded-xl border p-2">
          <div className="mb-2 flex items-center gap-2 text-xs"><strong className="truncate">{view.file.name}</strong>
            {view.kind === "csv" && view.rows && view.rows.length > 1 && <button type="button" className="ml-auto rounded-lg bg-[var(--color-primary)] px-2.5 py-1 text-white" onClick={() => importRows(view.rows!)}>Import into tracker</button>}
            <button type="button" className={view.kind === "csv" ? "" : "ml-auto"} onClick={() => setView(null)}>Close</button></div>
          {view.kind === "csv" && <div className="max-h-64 overflow-auto"><table className="w-full text-left text-xs"><tbody>{view.rows!.slice(0, 200).map((r, i) => (
            <tr key={i} className={i === 0 ? "font-semibold" : "border-t"}>{r.map((c, j) => <td key={j} className="px-2 py-1">{c}</td>)}</tr>))}</tbody></table></div>}
          {view.kind === "image" && <img src={view.url} alt={view.file.name} className="max-h-80 rounded-lg object-contain" />}
          {view.kind === "pdf" && <iframe title={view.file.name} src={view.url} className="h-80 w-full rounded-lg" />}
          {view.kind === "other" && <p className="text-xs">This file type can't be previewed. Use Download to open it.</p>}
        </div>)}
      {msg && <p role="status" className="mt-2 text-xs">{msg}</p>}
    </div>
  );
}
