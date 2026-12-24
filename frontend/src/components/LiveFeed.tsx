import ThemedSelect from "./ui/ThemedSelect";
import { Bookmark, BookmarkCheck, ExternalLink, RefreshCw, Search, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLiveFeed } from "../hooks/useLiveFeed";
import type { FeedDef } from "../data/liveFeedDefs";
import type { FeedItem } from "../services/liveFeeds";
import { askAI } from "./PageAICard";

const SAVED_KEY = "studify_feed_saved_v1";
const REFRESH_MS = 5 * 60_000;
const WINDOWS: [number, string][] = [[0, "Any time"], [1, "Last 24 h"], [7, "Last 7 days"], [30, "Last 30 days"]];
import { liveEntries, loadTracker, mergeTracker, saveTracker, STAGES, type Tracked as Saved } from "../services/tracker";
const readSaved = (): Saved => { try { return JSON.parse(localStorage.getItem(SAVED_KEY) ?? "{}"); } catch { return {}; } };

function ago(iso?: string | number | null, now = Date.now()) {
  if (!iso) return "";
  const t = typeof iso === "number" ? iso : Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 60) return `${Math.floor(s / 86400)} d ago`;
  return new Date(t).toLocaleDateString();
}

const chip = (on: boolean) => `shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${on ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white" : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]"}`;
const field = "rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]";

export default function LiveFeed({ feeds, initialFeed }: { feeds: FeedDef[]; initialFeed?: string }) {
  const [feedId, setFeedId] = useState(initialFeed ?? feeds[0].id);
  const feed = feeds.find((f) => f.id === feedId) ?? feeds[0];
  const [topic, setTopic] = useState(feed.topics?.[0]?.value ?? "");
  const [text, setText] = useState("");
  const [dq, setDq] = useState("");
  const [win, setWin] = useState(0);
  const [source, setSource] = useState("");
  const [sort, setSort] = useState<"new" | "top" | "az" | "match">(feed.personal ? "match" : "new");
  const [onlySaved, setOnlySaved] = useState(false);
  const [auto, setAuto] = useState(true);
  const [limit, setLimit] = useState(12);
  const [saved, setSaved] = useState<Saved>(readSaved);
  const [now, setNow] = useState(Date.now());

  useEffect(() => { const t = window.setTimeout(() => setDq(text.trim()), 450); return () => window.clearTimeout(t); }, [text]);
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 20_000); return () => window.clearInterval(t); }, []);
  // Saved cards follow the student to every device: merge with the server copy once, then push changes (newest change wins per card).
  const [synced, setSynced] = useState(false);
  useEffect(() => { let on = true; void loadTracker().then((server) => { if (!on) return; if (server) setSaved((mine) => { const m = mergeTracker(mine, server); try { localStorage.setItem(SAVED_KEY, JSON.stringify(m)); } catch { /* storage blocked */ } return m; }); setSynced(true); }); return () => { on = false; }; }, []);
  useEffect(() => { if (!synced) return; const t = window.setTimeout(() => void saveTracker(saved), 900); return () => window.clearTimeout(t); }, [saved, synced]);
  useEffect(() => { setLimit(12); }, [feedId, topic, dq, win, source, sort, onlySaved]);

  function pickFeed(id: string) {
    const next = feeds.find((f) => f.id === id) ?? feeds[0];
    setFeedId(id); setTopic(next.topics?.[0]?.value ?? ""); setSource(""); setSort(next.personal ? "match" : "new"); setOnlySaved(false); setText(""); setDq("");
  }

  const key = `${feed.id}|${topic}|${dq}`;
  const { items, loading, error, at, newIds, refresh } = useLiveFeed(key, (signal) => Promise.race([
    feed.fetch({ q: dq, topic, signal }),
    new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error("This is taking too long. Tap Refresh to try again.")), 25000)),
  ]), REFRESH_MS, auto);

  const pool: FeedItem[] = onlySaved ? liveEntries(saved).map((s) => s.item) : items;
  const sources = useMemo(() => [...new Set(pool.map((i) => i.source))], [pool]);
  const shown = useMemo(() => {
    const needle = dq.toLowerCase();
    let out = pool.filter((i) => !needle || !(onlySaved || feed.clientSearch) || `${i.title} ${i.subtitle ?? ""} ${i.summary ?? ""} ${(i.tags ?? []).join(" ")}`.toLowerCase().includes(needle));
    if (source) out = out.filter((i) => i.source === source);
    if (win && feed.dated !== false && !onlySaved) out = out.filter((i) => i.date && now - Date.parse(i.date) <= win * 864e5);
    if (sort === "new" && feed.dated !== false) out = [...out].sort((a, b) => (Date.parse(b.date ?? "") || 0) - (Date.parse(a.date ?? "") || 0));
    if (sort === "match") out = [...out].sort((a, b) => ((b.match ?? -1) - (a.match ?? -1)) || ((Date.parse(b.date ?? "") || 0) - (Date.parse(a.date ?? "") || 0)));
    if (sort === "top") out = [...out].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    if (sort === "az") out = [...out].sort((a, b) => a.title.localeCompare(b.title));
    return out;
  }, [pool, dq, source, win, sort, feed.dated, onlySaved, now]);

  function toggleSave(i: FeedItem) {
    const next = { ...saved };
    const was = next[i.id] && !next[i.id].removed;
    next[i.id] = was ? { ...next[i.id], removed: true, updated: Date.now() } : { item: i, feed: feed.id, status: "Saved", updated: Date.now() };
    setSaved(next);
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  }
  function setStage(id: string, status: string) {
    const next = { ...saved, [id]: { ...saved[id], status, updated: Date.now() } };
    setSaved(next);
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  }
  const filtersOn = Boolean(dq || win || source || (feed.topics && topic !== feed.topics[0].value));
  const savedCount = liveEntries(saved).length;

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Live feeds">
        {feeds.map((f) => <button key={f.id} role="tab" aria-selected={!onlySaved && f.id === feed.id} onClick={() => pickFeed(f.id)} className={chip(!onlySaved && f.id === feed.id)}>{f.icon} {f.label}</button>)}
        <button role="tab" aria-selected={onlySaved} onClick={() => setOnlySaved(!onlySaved)} className={chip(onlySaved)}><Bookmark size={12} className="mr-1 inline" />Saved ({savedCount})</button>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-4 py-3 text-xs">
        <span className="flex items-center gap-2 font-semibold"><span className="relative flex h-2.5 w-2.5"><span className={`absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 ${loading ? "animate-ping" : ""}`} /><span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${error && !items.length ? "bg-rose-500" : "bg-emerald-500"}`} /></span>{loading ? "Updating…" : "Live"}</span>
        <span className="opacity-70">{at ? `Updated ${ago(at, now)}` : "Waiting for first update"}{auto ? " · refreshes every 5 min" : " · auto-refresh off"}</span>
        <span className="opacity-60">{onlySaved ? "Your saved items" : feed.hint}</span>
        <div className="ml-auto flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="accent-[var(--color-primary)]" />Auto-refresh</label>
          <button onClick={() => void refresh()} disabled={loading} className="flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 py-1.5 font-medium hover:border-[var(--color-primary)] disabled:opacity-50"><RefreshCw size={13} className={loading ? "animate-spin" : ""} />Refresh now</button>
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-[1fr_auto_auto_auto_auto]">
        <label className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3">
          <Search size={15} className="opacity-60" />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={feed.placeholder ?? "Search"} aria-label="Search this feed" className="w-full bg-transparent py-2 text-sm outline-none" />
          {text && <button aria-label="Clear search" onClick={() => setText("")}><X size={14} /></button>}
        </label>
        {feed.topics && <ThemedSelect aria-label={feed.topicLabel ?? "Topic"} value={topic} onChange={(e) => setTopic(e.target.value)} className={field}>{feed.topics.map((o) => <option key={o.value} value={o.value}>{feed.topicLabel}: {o.label}</option>)}</ThemedSelect>}
        {feed.dated !== false && <ThemedSelect aria-label="Posted" value={win} onChange={(e) => setWin(Number(e.target.value))} className={field}>{WINDOWS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</ThemedSelect>}
        {sources.length > 1 && <ThemedSelect aria-label="Source" value={source} onChange={(e) => setSource(e.target.value)} className={field}><option value="">All sources</option>{sources.map((s) => <option key={s}>{s}</option>)}</ThemedSelect>}
        <ThemedSelect aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={field}>{feed.personal && <option value="match">Best match for me</option>}{feed.dated !== false && <option value="new">Newest first</option>}<option value="top">Most popular</option><option value="az">A to Z</option></ThemedSelect>
      </div>

      {newIds.size > 0 && !onlySaved && <p className="rounded-lg bg-emerald-100 px-3 py-2 text-xs font-medium text-emerald-900" role="status">{newIds.size} new {newIds.size === 1 ? "item" : "items"} arrived in the latest update. They are marked NEW.</p>}
      {!error && (feed.fetch as { notice?: string }).notice && <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{(feed.fetch as { notice?: string }).notice}</p>}
      {error && <p role="alert" className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-900">{error} {items.length > 0 && "Showing your last saved copy."}<button onClick={() => void refresh()} className="font-semibold underline">Try again</button><a href={feed.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">Open {feed.sourceName}</a></p>}

      {loading && !pool.length && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">{Array.from({ length: 6 }, (_, k) => <div key={k} className="h-36 animate-pulse rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/70" />)}</div>}

      {!loading && !shown.length && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm">
          <p className="font-medium">{onlySaved ? "Nothing saved yet. Tap the bookmark on any card." : "Nothing matches right now."}</p>
          {!onlySaved && <p className="mt-1 opacity-70">{filtersOn ? "Try Any time, All sources, or clear the search." : `${feed.sourceName} returned no items. Try Refresh now.`}</p>}
          {filtersOn && !onlySaved && <button onClick={() => { setText(""); setDq(""); setWin(0); setSource(""); setTopic(feed.topics?.[0]?.value ?? ""); }} className="mt-3 rounded-lg border px-3 py-1.5 text-xs font-medium">Clear all filters</button>}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.slice(0, limit).map((i) => {
          const isSaved = Boolean(saved[i.id] && !saved[i.id].removed);
          return (
            <article key={i.id} className={`flex flex-col rounded-2xl border bg-[var(--color-surface)] p-4 transition hover:shadow-md ${newIds.has(i.id) ? "border-emerald-500" : "border-[var(--color-border)]"}`}>
              <div className="flex items-start gap-2">
                <h3 className="min-w-0 flex-1 text-sm font-semibold leading-snug"><a href={i.url} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--color-primary)] hover:underline">{i.title}</a></h3>
                <button aria-label={isSaved ? "Remove from saved" : "Save"} aria-pressed={isSaved} onClick={() => toggleSave(i)} className="shrink-0">{isSaved ? <BookmarkCheck size={17} className="text-[var(--color-primary)]" /> : <Bookmark size={17} className="opacity-50" />}</button>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                {newIds.has(i.id) && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-white">NEW</span>}
                <span className="rounded-full bg-black/5 px-2 py-0.5">{i.source}</span>
                {i.badge && <span className="rounded-full bg-[var(--color-primary-soft)] px-2 py-0.5 text-[var(--color-primary)]">{i.badge}</span>}
                {i.match != null && <span className={`rounded-full px-2 py-0.5 ${i.match >= 60 ? "bg-emerald-100 text-emerald-900" : i.match > 0 ? "bg-amber-100 text-amber-900" : "bg-black/5"}`}>{i.match}% match</span>}
                {i.date && <span className="font-normal opacity-60">{i.fresh === "new" ? "Posted " : ""}{ago(i.date, now)}</span>}
              </div>
              {i.subtitle && <p className="mt-2 text-xs font-medium opacity-80">{i.subtitle}</p>}
              {i.summary && <p className="mt-1 line-clamp-3 flex-1 text-xs leading-relaxed opacity-75">{i.summary}</p>}
              {i.matched && i.matched.length > 0 && <p className="mt-2 text-[11px] font-medium text-emerald-700">Matches your skills: {i.matched.join(", ")}</p>}
              {i.tags && i.tags.length > 0 && <p className="mt-2 text-[11px] opacity-60">{i.tags.join(" · ")}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <a href={i.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-3 py-1.5 font-medium hover:border-[var(--color-primary)]">Open <ExternalLink size={12} /></a>
                {i.action && <a href={i.action.url} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 font-medium hover:border-[var(--color-primary)]">{i.action.label}</a>}
                {feed.ai && <button onClick={() => askAI(feed.ai!(i), "short")} className="flex items-center gap-1 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 font-medium text-white"><Sparkles size={12} />{feed.aiLabel ?? "Ask AI"}</button>}
                {isSaved && /jobs|intern/.test(saved[i.id].feed) && <ThemedSelect aria-label="Application status" value={saved[i.id].status ?? "Saved"} onChange={(e) => setStage(i.id, e.target.value)} className={`${field} !py-1 text-xs`}>{STAGES.map((st) => <option key={st}>{st}</option>)}</ThemedSelect>}
                {i.stat && <span className="ml-auto opacity-60">{i.stat}</span>}
              </div>
            </article>
          );
        })}
      </div>
      {shown.length > limit && <div className="text-center"><button onClick={() => setLimit(limit + 12)} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium hover:border-[var(--color-primary)]">Show more ({shown.length - limit} left)</button></div>}
      <p className="text-xs opacity-60">Live data comes straight from free public sources ({feed.sourceName} and others). No account, key or payment needed. Always confirm deadlines and eligibility on the original site.</p>
    </div>
  );
}
