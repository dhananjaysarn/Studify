import { useCallback, useEffect, useRef, useState } from "react";
import type { FeedItem } from "../services/liveFeeds";

type Cache = { items: FeedItem[]; at: number };
const read = (k: string): Cache | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };

/**
 * Fetches a live feed, shows the last saved copy instantly, then keeps it fresh:
 * refreshes on a timer, when the tab becomes visible again, and when the network returns.
 * `newIds` = items that were not in the previous copy, so students can see what just changed.
 */
export function useLiveFeed(key: string, load: (signal: AbortSignal) => Promise<FeedItem[]>, refreshMs: number, auto: boolean) {
  const ck = `studify_feed:${key}`;
  const [state, setState] = useState<{ items: FeedItem[]; at: number | null; loading: boolean; error: string; newIds: Set<string> }>({ items: [], at: null, loading: true, error: "", newIds: new Set() });
  const loadRef = useRef(load);
  const prevIds = useRef<Set<string>>(new Set());
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => { loadRef.current = load; });

  const run = useCallback(async () => {
    ctrl.current?.abort();
    const c = new AbortController(); ctrl.current = c;
    setState((s) => ({ ...s, loading: true }));
    try {
      const items = (await loadRef.current(c.signal)).slice(0, 60);
      if (c.signal.aborted) return;
      const seen = new Set<string>(), fresh = new Set<string>();
      const unique = items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
      if (prevIds.current.size) for (const i of unique) if (!prevIds.current.has(i.id)) fresh.add(i.id);
      prevIds.current = seen;
      const at = Date.now();
      try { localStorage.setItem(ck, JSON.stringify({ items: unique.slice(0, 40), at })); } catch { /* storage full or blocked */ }
      setState({ items: unique, at, loading: false, error: "", newIds: fresh });
    } catch (e) {
      if (c.signal.aborted) return;
      setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : "Could not load this feed." }));
    }
  }, [ck]);

  useEffect(() => {
    const cached = read(ck);
    prevIds.current = new Set((cached?.items ?? []).map((i) => i.id));
    setState({ items: cached?.items ?? [], at: cached?.at ?? null, loading: true, error: "", newIds: new Set() });
    const fresh = cached && Date.now() - cached.at < 45_000;
    if (!fresh) void run(); else setState((s) => ({ ...s, loading: false }));
    const stale = () => { const at = read(ck)?.at ?? 0; if (document.visibilityState === "visible" && Date.now() - at > 60_000) void run(); };
    const timer = auto ? window.setInterval(() => { if (document.visibilityState === "visible") void run(); }, refreshMs) : 0;
    document.addEventListener("visibilitychange", stale);
    window.addEventListener("online", stale);
    return () => { ctrl.current?.abort(); if (timer) window.clearInterval(timer); document.removeEventListener("visibilitychange", stale); window.removeEventListener("online", stale); };
  }, [ck, run, refreshMs, auto]);

  return { ...state, refresh: run };
}
