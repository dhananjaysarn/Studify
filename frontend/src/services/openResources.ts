/**
 * Live study resources from trusted open sources. No API keys needed, all CORS-enabled.
 * - OpenAlex: peer-reviewed / open-access papers (with legal PDF links)
 * - Open Library + Internet Archive: free-to-borrow/download books
 * - Wikipedia REST: quick, cited topic summaries
 */
export type LiveResource = {
  id: string;
  title: string;
  author: string;
  year?: number;
  source: "OpenAlex" | "Open Library" | "Wikipedia";
  url: string;        // landing page
  pdfUrl?: string;    // direct download when openly available
  summary?: string;
};

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Source returned ${res.status}`);
  return res.json() as Promise<T>;
}

export async function searchPapers(query: string): Promise<LiveResource[]> {
  const q = encodeURIComponent(query);
  const data = await getJson<any>(
    `https://api.openalex.org/works?search=${q}&filter=open_access.is_oa:true&per-page=12&sort=relevance_score:desc`
  );
  return (data.results ?? []).map((w: any): LiveResource => ({
    id: w.id,
    title: w.title ?? "Untitled",
    author: (w.authorships ?? []).slice(0, 3).map((a: any) => a.author?.display_name).filter(Boolean).join(", ") || "Unknown",
    year: w.publication_year,
    source: "OpenAlex",
    url: w.doi ?? w.id,
    pdfUrl: w.best_oa_location?.pdf_url ?? undefined,
  }));
}

export async function searchBooks(query: string): Promise<LiveResource[]> {
  const q = encodeURIComponent(query);
  const data = await getJson<any>(
    `https://openlibrary.org/search.json?q=${q}&has_fulltext=true&limit=12&fields=key,title,author_name,first_publish_year,ia`
  );
  return (data.docs ?? []).map((d: any): LiveResource => ({
    id: d.key,
    title: d.title,
    author: (d.author_name ?? ["Unknown"]).slice(0, 2).join(", "),
    year: d.first_publish_year,
    source: "Open Library",
    url: `https://openlibrary.org${d.key}`,
    pdfUrl: d.ia?.[0] ? `https://archive.org/download/${d.ia[0]}/${d.ia[0]}.pdf` : undefined,
  }));
}

export async function topicSummary(topic: string): Promise<LiveResource | null> {
  try {
    const d = await getJson<any>(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`);
    if (!d.extract) return null;
    return {
      id: d.pageid?.toString() ?? topic, title: d.title, author: "Wikipedia contributors",
      source: "Wikipedia", url: d.content_urls?.desktop?.page ?? "", summary: d.extract,
    };
  } catch { return null; }
}
