import { api } from "./api";

export type LibType = "all" | "textbook" | "paper" | "notes" | "video" | "qa" | "define" | "opensource";
export type LibItem = {
  id: string; source: string; kind: string; title: string; authors: string; year: number | null; snippet: string;
  url: string; pdf_url: string; readable: boolean; license: string; license_url: string;
};
export type LibContent = { title: string; text: string; embed_url?: string; stale?: boolean; url: string; license: string; license_url: string; links: { label: string; url: string }[]; readable?: boolean; message?: string };
export type SearchResult = { results: LibItem[]; errors: { source: string; message: string }[]; stale_sources?: string[]; disabled?: { source: string; label: string; needs: string | null; signup_url: string }[] };
export type SourceStatus = { sources: { source: string; label: string; kind: string; enabled: boolean; needs_key: string | null; signup_url: string; status: string }[]; optional_keys: { env: string; benefit: string; signup_url: string; configured: boolean }[] };

export const SOURCE_LABEL: Record<string, string> = { wikipedia: "Wikipedia", wikibooks: "Wikibooks", wikiversity: "Wikiversity", openalex: "OpenAlex", doaj: "DOAJ journals", gutenberg: "Project Gutenberg", openlibrary: "Open Library", arxiv: "arXiv", stackexchange: "Stack Exchange", dictionary: "Dictionary", github: "GitHub", youtube: "YouTube" };

/** With the backend: one cached, merged search across 7 free open sources. Without it (demo): direct browser calls to 2 of them. */
export async function searchLibrary(p: { q: string; subject: string; type: LibType }): Promise<SearchResult> {
  const qs = new URLSearchParams({ q: p.q, subject: p.subject, type: p.type });
  if (api.isConfigured) return (await api.get<SearchResult>(`/library/search/?${qs}`)) ?? { results: [], errors: [] };
  const query = `${p.subject} ${p.q}`.trim();
  const out: LibItem[] = [], errors: SearchResult["errors"] = [];
  const base = { authors: "", year: null as number | null, pdf_url: "", license_url: "" };
  if (p.type === "all" || p.type === "notes") {
    try {
      const d = await (await fetch(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&gsrnamespace=0&prop=extracts|info&exintro=1&explaintext=1&exlimit=max&inprop=url&format=json&formatversion=2&origin=*`)).json();
      for (const pg of (d.query?.pages ?? []) as { pageid: number; title: string; extract?: string; fullurl?: string }[])
        out.push({ ...base, id: `wikipedia:${pg.pageid}`, source: "wikipedia", kind: "notes", title: pg.title, snippet: (pg.extract ?? "").slice(0, 400), url: pg.fullurl ?? "", readable: true, license: "CC BY-SA 4.0", license_url: "https://creativecommons.org/licenses/by-sa/4.0/" });
    } catch { errors.push({ source: "wikipedia", message: "Source unavailable right now." }); }
  }
  if (p.type === "all" || p.type === "paper") {
    try {
      const d = await (await fetch(`https://api.openalex.org/works?search=${encodeURIComponent(query)}&filter=open_access.is_oa:true&per-page=6`)).json();
      for (const w of (d.results ?? []) as Record<string, any>[]) { // eslint-disable-line @typescript-eslint/no-explicit-any
        const inv = (w.abstract_inverted_index ?? {}) as Record<string, number[]>;
        const abs = Object.entries(inv).flatMap(([word, pos]) => pos.map((i) => [i, word] as const)).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(" ");
        out.push({ ...base, id: `openalex:${String(w.id).split("/").pop()}`, source: "openalex", kind: "paper", title: w.title ?? "Untitled", authors: (w.authorships ?? []).slice(0, 3).map((a: any) => a.author?.display_name).join(", "), year: w.publication_year ?? null, snippet: abs.slice(0, 400), url: w.doi ?? w.id, pdf_url: w.best_oa_location?.pdf_url ?? "", readable: true, license: "Open access (check the paper's licence)" }); // eslint-disable-line @typescript-eslint/no-explicit-any
      }
    } catch { errors.push({ source: "openalex", message: "Source unavailable right now." }); }
  }
  return { results: out, errors };
}

export async function getContent(item: LibItem): Promise<LibContent> {
  const ref = item.id.split(":")[1];
  if (api.isConfigured) return (await api.get<LibContent>(`/library/content/?source=${item.source}&ref=${encodeURIComponent(ref)}`)) as LibContent;
  if (item.source === "wikipedia") {
    const d = await (await fetch(`https://en.wikipedia.org/w/api.php?action=query&pageids=${ref}&prop=extracts&explaintext=1&format=json&formatversion=2&origin=*`)).json();
    return { title: item.title, text: String(d.query?.pages?.[0]?.extract ?? "").slice(0, 40000), url: item.url, license: item.license, license_url: item.license_url, links: [] };
  }
  return { title: item.title, text: item.snippet, url: item.url, license: item.license, license_url: item.license_url, links: item.pdf_url ? [{ label: "Download PDF", url: item.pdf_url }] : [] };
}

export async function saveMaterial(m: { title: string; subject: string; kind: string; source_url?: string; content: unknown }) {
  if (!api.isConfigured) throw new Error("Saving needs the Studify backend to be connected.");
  const r = await api.post("/saved/", { source_url: "", ...m });
  window.dispatchEvent(new Event("studify:saved")); // any open "My saved material" list refreshes itself
  return r;
}

export async function getSourceStatus(): Promise<SourceStatus | null> {
  return api.isConfigured ? api.get<SourceStatus>("/library/sources/") : null;
}

export type Job = { id: string; source: string; title: string; company: string; location: string; url: string; posted: string; category: string };
export async function searchJobs(q: string, country: string): Promise<{ results: Job[]; errors: { source: string }[]; stale_sources?: string[] }> {
  if (!api.isConfigured) throw new Error("Live jobs need the Studify backend to be connected.");
  return (await api.get(`/library/jobs/?${new URLSearchParams({ q, country })}`)) as { results: Job[]; errors: { source: string }[]; stale_sources?: string[] };
}
