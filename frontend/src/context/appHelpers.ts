import type { Document } from "../types";

export type ApiRecord = Record<string, unknown>;

export function apiList<T extends ApiRecord>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object" && Array.isArray((payload as { results?: unknown }).results)) {
    return (payload as { results: T[] }).results;
  }
  return [];
}

export function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/** API ids are numbers; keep them as strings (text() would turn them into ""). */
export function idText(value: unknown): string {
  return typeof value === "string" ? value : typeof value === "number" ? String(value) : "";
}

export function number(value: unknown, fallback = 0): number {
  return typeof value === "number" ? value : fallback;
}

export function normalizeDocument(item: ApiRecord): Document {
  const status = text(item.status, "UPLOADED").toLowerCase();
  return {
    id: idText(item.id),
    name: text(item.filename, "Untitled document"),
    subject: text(item.subject),
    uploadedAt: text(item.uploaded_at, "Just now"),
    status: status === "completed" ? "completed" : status === "failed" ? "failed" : status === "processing" ? "analyzing" : "uploading",
    summary: text(item.summary) || undefined,
    keyPoints: Array.isArray(item.metadata) ? item.metadata.map(String) : undefined,
  };
}
