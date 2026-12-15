import { api } from "./api";

export type StoredFile = { id: string; name: string; category: string; ref: string; size: number; content_type: string; uploaded_at: string };

export const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.csv,.txt,.xlsx,.xls,.doc,.docx,.ppt,.pptx,.zip";
export const MAX_MB = 5;

export const listFiles = async (category: string): Promise<StoredFile[]> => {
  const r = await api.get<{ results: StoredFile[] }>(`/files/?category=${encodeURIComponent(category)}`);
  return r?.results ?? [];
};
export const uploadFile = (file: File, category: string, ref = "") => {
  const fd = new FormData();
  fd.append("file", file); fd.append("category", category); fd.append("ref", ref);
  return api.upload<StoredFile>("/files/", fd);
};
export const deleteFile = (id: string) => api.delete(`/files/${id}/`);
export const downloadFile = (f: Pick<StoredFile, "id" | "name">) => api.download(`/files/${f.id}/`, f.name);
export const sizeLabel = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

/** Tiny CSV parser (quotes supported) for previewing uploaded attendance sheets. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); cell = ""; if (row.some((x) => x.trim())) rows.push(row); row = []; }
    else cell += c;
  }
  row.push(cell); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}
export const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
export function saveText(name: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 3000);
}
