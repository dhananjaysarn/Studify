import Discover from "./Discover";
import { useSearchParams } from "react-router-dom";
import { Bookmark, BookmarkCheck, ExternalLink, Search, Sparkles, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { askAI } from "../components/PageAICard";
import LiveFeed from "../components/LiveFeed";
import { exploreFeeds } from "../data/liveFeedDefs";
import { CATALOG, CATEGORIES, type Cost, type Item, type Sector } from "../data/discoverCatalog";

const SAVED = "studify_discover_saved";
const readSaved = (): string[] => { try { return JSON.parse(localStorage.getItem(SAVED) ?? "[]"); } catch { return []; } };
const keyOf = (x: Item) => `${x.cat}:${x.name}`;
const costTone: Record<Cost, string> = { Free: "bg-emerald-100 text-emerald-800", Paid: "bg-rose-100 text-rose-800", Freemium: "bg-amber-100 text-amber-800" };
const sectorTone: Record<Sector, string> = { Government: "bg-blue-100 text-blue-800", Private: "bg-violet-100 text-violet-800", Open: "bg-slate-200 text-slate-800" };
const sectorLabel: Record<Sector, string> = { Government: "Government", Private: "Private", Open: "Non-profit / Open" };

function Directory() {
  const navigate = useNavigate();
  const [cat, setCat] = useState(CATEGORIES[0].id);
  const [q, setQ] = useState("");
  const [cost, setCost] = useState<"All" | "Free" | "Paid">("All");
  const [sector, setSector] = useState<"All" | Sector>("All");
  const [onlySaved, setOnlySaved] = useState(false);
  const [saved, setSaved] = useState<string[]>(readSaved);

  const current = CATEGORIES.find((c) => c.id === cat)!;
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c.id, CATALOG.filter((x) => x.cat === c.id).length])), []);

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    // When searching, look in every category; otherwise stay inside the chosen one.
    return CATALOG.filter((x) => (needle || onlySaved ? true : x.cat === cat))
      .filter((x) => !onlySaved || saved.includes(keyOf(x)))
      .filter((x) => cost === "All" || x.cost === cost || x.cost === "Freemium")
      .filter((x) => sector === "All" || x.sector === sector)
      .filter((x) => !needle || `${x.name} ${x.desc} ${(x.tags ?? []).join(" ")} ${x.cat}`.toLowerCase().includes(needle));
  }, [cat, q, cost, sector, onlySaved, saved]);

  function toggle(x: Item) {
    const k = keyOf(x);
    const next = saved.includes(k) ? saved.filter((s) => s !== k) : [...saved, k];
    setSaved(next);
    try { localStorage.setItem(SAVED, JSON.stringify(next)); } catch { /* storage unavailable */ }
  }
  const chip = (on: boolean) => `shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${on ? "bg-[var(--color-primary)] text-white" : "hover:bg-black/5"}`;

  return (
    <div className="space-y-5">

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Categories">
        {CATEGORIES.map((c) => (
          <button key={c.id} role="tab" aria-selected={!onlySaved && !q && cat === c.id} onClick={() => { setCat(c.id); setQ(""); setOnlySaved(false); }}
            className={chip(!onlySaved && !q && cat === c.id)}>{c.icon} {c.label} <span className="opacity-60">({counts[c.id]})</span></button>))}
      </div>

      <div className="grid gap-2 md:grid-cols-[1fr_auto_auto_auto]">
        <label className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-3">
          <Search size={15} className="opacity-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search all categories (e.g. AWS, hackathon, Germany)" className="w-full bg-transparent py-2 text-sm outline-none" />
        </label>
        <div className="flex gap-1.5">{(["All", "Free", "Paid"] as const).map((c) => <button key={c} onClick={() => setCost(c)} className={chip(cost === c)}>{c}</button>)}</div>
        <div className="flex gap-1.5 overflow-x-auto">{(["All", "Government", "Private", "Open"] as const).map((c) => <button key={c} onClick={() => setSector(c)} className={chip(sector === c)}>{c === "Open" ? "Non-profit" : c}</button>)}</div>
        <button onClick={() => setOnlySaved(!onlySaved)} className={chip(onlySaved)}><Bookmark size={12} className="mr-1 inline" />Saved ({saved.length})</button>
      </div>

      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--color-border)] p-3">
        <p className="text-sm"><strong>{current.icon} {current.label}</strong> <span className="opacity-60">· {current.hint}</span></p>
        <button className="ml-auto flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs text-white" onClick={() => askAI(current.ai, "steps")}><Wand2 size={13} />Ask AI what fits me</button>
      </section>

      {items.length === 0 && <p className="rounded-xl border p-6 text-center text-sm opacity-70">Nothing matches these filters. Try All, or clear the search.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((x) => {
          const isSaved = saved.includes(keyOf(x));
          const internal = x.url?.startsWith("/");
          return (
            <article key={keyOf(x)} className="flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <div className="flex items-start gap-2">
                <h2 className="min-w-0 flex-1 text-sm font-semibold">{x.name}</h2>
                <button aria-label={isSaved ? "Remove from saved" : "Save"} onClick={() => toggle(x)} className="shrink-0">{isSaved ? <BookmarkCheck size={17} className="text-[var(--color-primary)]" /> : <Bookmark size={17} className="opacity-50" />}</button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${costTone[x.cost]}`}>{x.cost}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${sectorTone[x.sector]}`}>{sectorLabel[x.sector]}</span>
                {(q || onlySaved) && <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px]">{CATEGORIES.find((c) => c.id === x.cat)?.label}</span>}
              </div>
              <p className="mt-2 flex-1 text-xs leading-relaxed opacity-80">{x.desc}</p>
              {x.tags && x.tags.length > 0 && <p className="mt-2 text-[11px] opacity-60">{x.tags.join(" · ")}</p>}
              <div className="mt-3 flex gap-2">
                {x.url && (internal
                  ? <button onClick={() => navigate(x.url!)} className="flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs">Open in Studify</button>
                  : <a href={x.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs">Visit <ExternalLink size={12} /></a>)}
                {x.cat === "projects" && <button onClick={() => askAI(`Give me a step-by-step plan to build this project: ${x.name}. ${x.desc} Include tech stack, weekly milestones and what to show in my portfolio.`, "steps")} className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs text-white">Plan with AI</button>}
              </div>
            </article>);
        })}
      </div>
      <p className="text-xs opacity-60">Listings are a curated starting point, not an endorsement. Always confirm eligibility, deadlines and fees on the official site.</p>
    </div>
  );
}

export default function DiscoverHub() {
  const [mode, setMode] = useState<"live" | "directory" | "mine">(useSearchParams()[0].get("view") === "mine" ? "mine" : "live");
  const tab = (on: boolean) => `rounded-full px-4 py-2 text-sm font-semibold transition ${on ? "bg-[var(--color-primary)] text-white" : "border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]"}`;
  return (
    <div className="space-y-5">
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em] text-[var(--color-primary)]"><Sparkles size={14} />Discover</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Explore what is new</h1>
        <p className="mt-1 text-sm opacity-70">Hackathons, open-source issues, projects, news and articles, refreshed automatically. Jobs, internships and courses are in Grow. Scholarships and schemes are in the Directory.</p>
      </header>
      <div className="flex gap-2" role="tablist" aria-label="Discover view">
        <button role="tab" aria-selected={mode === "live"} onClick={() => setMode("live")} className={tab(mode === "live")}>⚡ Live now</button>
        <button role="tab" aria-selected={mode === "directory"} onClick={() => setMode("directory")} className={tab(mode === "directory")}>📂 Directory</button>
        <button role="tab" aria-selected={mode === "mine"} onClick={() => setMode("mine")} className={tab(mode === "mine")}>🎯 My opportunities</button>
      </div>
      {mode === "live" ? <LiveFeed feeds={exploreFeeds} /> : mode === "directory" ? <Directory /> : <Discover />}
    </div>
  );
}
