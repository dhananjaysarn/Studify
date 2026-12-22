import { api } from "./api";
import type { FeedItem } from "./liveFeeds";

export const STAGES = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
export type TrackedEntry = { item: FeedItem; feed: string; status?: string; updated?: number; removed?: boolean };
export type Tracked = Record<string, TrackedEntry>;

/** Merge two copies (this device + the server): per card the newest change wins, so removing a card on one device also removes it on the other. */
export function mergeTracker(a: Tracked, b: Tracked): Tracked {
  const out: Tracked = { ...a };
  for (const [id, e] of Object.entries(b)) {
    const mine = out[id];
    if (!mine || (e.updated ?? 0) > (mine.updated ?? 0)) out[id] = e;
  }
  return out;
}
export const liveEntries = (t: Tracked) => Object.values(t).filter((e) => !e.removed);

export async function loadTracker(): Promise<Tracked | null> {
  if (!api.isConfigured) return null;
  try { return (await api.get<{ saved: Tracked }>("/library/tracker/"))?.saved ?? {}; } catch { return null; } // not signed in or offline: keep working locally
}
export async function saveTracker(t: Tracked): Promise<Tracked | null> {
  if (!api.isConfigured) return null;
  try { return (await api.put<{ saved: Tracked }>("/library/tracker/", { saved: t }))?.saved ?? null; } catch { return null; }
}
