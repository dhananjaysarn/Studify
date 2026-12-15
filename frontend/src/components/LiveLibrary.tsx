import ThemedSelect from "./ui/ThemedSelect";
import { Download, ExternalLink, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { getContent, getSourceStatus, saveMaterial, searchLibrary, SOURCE_LABEL, type LibContent, type LibItem, type LibType, type SearchResult, type SourceStatus } from "../services/library";
import { logSignal, useStudyProfile } from "../store/studyProfile";
import { downloadText } from "../utils/markdown";

type Props = { mode: "materials" | "notes" | "lab"; defaultQuery?: string };
const TYPES: [LibType, string][] = [["all", "Everything"], ["textbook", "Textbooks"], ["paper", "Research papers"], ["notes", "Notes & explainers"], ["video", "Video lectures"], ["qa", "Q&A (doubts)"], ["define", "Dictionary"], ["opensource", "Open-source starter issues"]];
const inp = "rounded-xl border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";

export default function LiveLibrary({ mode, defaultQuery = "" }: Props) {
  const { profile } = useStudyProfile();
  const mySubjects = profile.schedule.subjects.split(",").map((s) => s.trim()).filter(Boolean);
  const [q, setQ] = useState(defaultQuery);
  const [subject, setSubject] = useState("");
  const [type, setType] = useState<LibType>(mode === "materials" ? "textbook" : mode === "notes" ? "notes" : "all");
  const [res, setRes] = useState<SearchResult | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [reader, setReader] = useState<{ item: LibItem; content?: LibContent; loading: boolean; error?: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState<SourceStatus | null>(null);
  useEffect(() => { void getSourceStatus().then(setStatus).catch(() => undefined); }, []);

  async function run() {
    if (!q.trim() && !subject.trim()) return;
    setState("loading"); setReader(null); setMsg("");
    try { setRes(await searchLibrary({ q: q.trim(), subject: subject.trim(), type })); setState("idle"); logSignal("library_search", `${subject} ${q} (${type})`); }
    catch (e) { setState("error"); setMsg((e as { status?: number })?.status === 429 ? "You're searching very quickly. Please wait a minute and try again." : ""); }
  }
  async function open(item: LibItem) {
    setReader({ item, loading: true });
    try { setReader({ item, content: await getContent(item), loading: false }); logSignal("library_read", item.title); }
    catch { setReader({ item, loading: false, error: "Couldn't load this content. Try again, or open the source." }); }
  }
  const save = async (item: LibItem, c?: LibContent) => {
    try { await saveMaterial({ title: item.title, subject: subject || q, kind: "library", source_url: item.url, content: { source: SOURCE_LABEL[item.source] ?? item.source, license: item.license, text: c?.text ?? item.snippet, link: item.url } }); setMsg("Saved to My saved material."); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Couldn't save."); }
  };
  const download = (item: LibItem, c?: LibContent) => downloadText(`${item.title}.md`, `# ${item.title}\n\nSource: ${SOURCE_LABEL[item.source] ?? item.source} (${item.url})\nLicense: ${item.license}\n\n${c?.text ?? item.snippet}\n`);

  return (
    <section className="mb-6 rounded-2xl border border-[var(--color-border)] p-4">
      <h3 className="font-semibold">Live study library</h3>
      <p className="text-xs opacity-70">Searches free, trusted open sources (Wikipedia, Wikibooks, Wikiversity, OpenAlex, DOAJ journals, Project Gutenberg, Open Library). Read it here, download it, or save it.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-4">
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject (e.g. Operating Systems)" className={`${inp} sm:col-span-2`} />
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run()} placeholder="Topic (e.g. deadlock)" className={inp} />
        <ThemedSelect value={type} onChange={(e) => setType(e.target.value as LibType)} className={inp} aria-label="Material type">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</ThemedSelect>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {mySubjects.map((s) => <button key={s} onClick={() => setSubject(s)} className={`rounded-full border px-2.5 py-1 text-[11px] ${subject === s ? "bg-[var(--color-primary)] text-white" : ""}`}>{s}</button>)}
        <button onClick={run} className="ml-auto flex items-center gap-1 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm text-white"><Search size={15} />Search</button>
      </div>
      {state === "loading" && <p className="mt-3 text-sm">Searching trusted sources…</p>}
      {state === "error" && <p role="alert" className="mt-3 text-sm text-red-500">{msg || "Couldn't search. Check your connection and try again."}</p>}
      {res && res.stale_sources && res.stale_sources.length > 0 && <p className="mt-3 text-xs text-amber-700">Showing earlier saved results for {res.stale_sources.map((e) => SOURCE_LABEL[e] ?? e).join(", ")} because the source is temporarily down.</p>}
      {res && res.disabled && res.disabled.length > 0 && <p className="mt-3 text-xs text-amber-700">{res.disabled.map((d) => d.label).join(", ")} {res.disabled.length === 1 ? "is" : "are"} switched off until a free API key is added by your admin{res.disabled[0].needs ? ` (${res.disabled[0].needs})` : ""}.</p>}
      {res && res.errors.length > 0 && <p className="mt-3 text-xs text-amber-700">Some sources didn't respond: {res.errors.map((e) => SOURCE_LABEL[e.source] ?? e.source).join(", ")}. The others are shown.</p>}
      {res && state === "idle" && res.results.length === 0 && <p className="mt-3 text-sm opacity-70">Nothing found. Try a broader topic or another material type.</p>}
      {msg && <p role="status" className="mt-2 text-xs">{msg}</p>}

      <ul className="mt-3 space-y-2">
        {res?.results.map((r) => (
          <li key={r.id} className="rounded-xl border border-[var(--color-border)] p-3">
            <div className="flex items-start justify-between gap-2"><p className="text-sm font-medium">{r.title}</p><span className="shrink-0 rounded-full bg-[var(--color-primary-soft)] px-2 py-0.5 text-[10px]">{SOURCE_LABEL[r.source] ?? r.source}</span></div>
            <p className="text-xs opacity-70">{[r.authors, r.year, r.license].filter(Boolean).join(" · ")}</p>
            {r.snippet && <p className="mt-1 line-clamp-3 text-xs opacity-90">{r.snippet}</p>}
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              {r.readable && <button className="font-medium underline" onClick={() => open(r)}>Read here</button>}
              {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 underline"><ExternalLink size={12} />Open source</a>}
              {r.pdf_url && <a href={r.pdf_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 underline"><Download size={12} />{r.pdf_url.endsWith(".pdf") ? "PDF" : "Download"}</a>}
              <button className="underline" onClick={() => save(r)}>Save</button>
            </div>
          </li>))}
      </ul>

      {reader && (
        <div className="mt-4 rounded-2xl border-2 border-[var(--color-primary)] p-4" role="region" aria-label="Reader">
          <div className="flex items-start justify-between gap-2"><p className="font-semibold">{reader.item.title}</p><button className="text-xs underline" onClick={() => setReader(null)}>Close</button></div>
          {reader.loading && <p className="mt-2 text-sm">Loading…</p>}
          {reader.error && <p role="alert" className="mt-2 text-sm text-red-500">{reader.error}</p>}
          {reader.content && <>
            {reader.content.embed_url?.startsWith("https://www.youtube-nocookie.com/embed/") && (
              <iframe title={reader.item.title} src={reader.content.embed_url} className="mt-2 aspect-video w-full rounded-lg" allowFullScreen referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-presentation" allow="encrypted-media; picture-in-picture" />)}
            {reader.content.text && <div className="mt-2 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[var(--color-primary-soft)] p-3 text-sm leading-relaxed">{reader.content.text}</div>}
            <p className="mt-2 text-[11px] opacity-70">Source: {SOURCE_LABEL[reader.item.source] ?? reader.item.source} · Licence: {reader.content.license_url ? <a className="underline" href={reader.content.license_url} target="_blank" rel="noopener noreferrer">{reader.content.license}</a> : reader.content.license}. Shown with attribution. Verify important facts in your textbook.</p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              <button className="underline" onClick={() => save(reader.item, reader.content)}>Save to my material</button>
              <button className="underline" onClick={() => download(reader.item, reader.content)}>Download as notes (.md)</button>
              {reader.content.links.map((l) => <a key={l.url} className="underline" href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>)}
            </div></>}
        </div>)}
      {status && (
        <details className="mt-4 text-xs"><summary className="cursor-pointer opacity-70">Sources and free keys</summary>
          <ul className="mt-2 space-y-1">{status.sources.map((x) => <li key={x.source}>{x.enabled ? (x.status === "paused" ? "⏸" : "✅") : "🔑"} {x.label}{!x.enabled && x.needs_key ? ` needs a free key (${x.needs_key})` : x.status === "paused" ? " (paused after repeated failures, retrying soon)" : ""}</li>)}</ul>
          <p className="mt-2 opacity-70">Optional free keys raise limits: {status.optional_keys.filter((k) => !k.configured).map((k) => k.env).join(", ") || "all configured"}. See SETUP.md.</p></details>)}
    </section>
  );
}
