/**
 * Live feeds for Discover, Learn and Grow.
 * Every source is free, needs NO API key, and is called straight from the browser.
 * A failing source throws a readable message; the UI keeps showing the last good results.
 */
export type FeedItem = {
  id: string; title: string; url: string; source: string;
  subtitle?: string; summary?: string; date?: string; tags?: string[];
  badge?: string; score?: number; stat?: string; action?: { label: string; url: string };
  /** 0-100 skill match for this student (null/undefined = no skills known), the skills that matched, and how fresh the posting is. */
  match?: number | null; matched?: string[]; fresh?: string;
};
export type FeedQuery = { q: string; topic: string; signal?: AbortSignal };
export type FeedFn = (x: FeedQuery) => Promise<FeedItem[]>;

import { api } from "./api";

const enc = encodeURIComponent;
const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const strip = (s = "") => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const decode = (s = "") => { const t = document.createElement("textarea"); t.innerHTML = s; return t.value; };
const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n).trim()}…` : s);
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const r = await fetch(url, { signal });
  if (r.status === 403 || r.status === 429) throw new Error("This free source is limiting requests for a moment. Showing your last results; it retries automatically.");
  if (!r.ok) throw new Error(`The source answered with an error (${r.status}).`);
  return (await r.json()) as T;
}
/* eslint-disable @typescript-eslint/no-explicit-any */

/** Remotive + Arbeitnow: real job and internship postings. */
export const jobs: FeedFn = async ({ q, topic, signal }) => {
  const term = [topic, q].filter(Boolean).join(" ").trim();
  const [rem, arb] = await Promise.allSettled([
    getJson<any>(`https://remotive.com/api/remote-jobs?${term ? `search=${enc(term)}&` : ""}limit=40`, signal),
    getJson<any>("https://www.arbeitnow.com/api/job-board-api", signal),
  ]);
  if (rem.status === "rejected" && arb.status === "rejected") throw new Error("Job boards could not be reached. Check your connection.");
  const out: FeedItem[] = [];
  if (rem.status === "fulfilled") for (const j of rem.value.jobs ?? []) out.push({
    id: `rem:${j.id}`, title: j.title, url: j.url, source: "Remotive", date: j.publication_date,
    subtitle: `${j.company_name} · ${j.candidate_required_location || "Remote"}`,
    summary: short(strip(j.description), 200), tags: [j.category, ...(j.tags ?? []).slice(0, 3)].filter(Boolean),
    badge: String(j.job_type ?? "").replace(/_/g, " ") || undefined, stat: j.salary || undefined,
  });
  if (arb.status === "fulfilled") {
    const words = term.toLowerCase().split(/\s+/).filter(Boolean);
    for (const j of arb.value.data ?? []) {
      const hay = `${j.title} ${(j.tags ?? []).join(" ")} ${strip(j.description)}`.toLowerCase();
      if (words.length && !words.some((w) => hay.includes(w))) continue;
      out.push({
        id: `arb:${j.slug}`, title: j.title, url: j.url, source: "Arbeitnow",
        date: j.created_at ? new Date(j.created_at * 1000).toISOString() : undefined,
        subtitle: `${j.company_name} · ${j.location || (j.remote ? "Remote" : "On-site")}`,
        summary: short(strip(j.description), 200), tags: (j.tags ?? []).slice(0, 4), badge: j.remote ? "remote" : undefined,
      });
    }
  }
  return out;
};

/** Devpost: open and upcoming hackathons with deadlines and prizes. */
export const hackathons: FeedFn = async ({ q }) => {
  const d = await api.get<any>(`/library/hackathons/${q ? `?q=${enc(q)}` : ""}`);
  if (d.unavailable) throw new Error("Devpost could not be reached. Open Devpost to see hackathons.");
  return (d.hackathons ?? []).map((h: any): FeedItem => ({
    id: `dp:${h.id}`, title: h.title, url: h.url, source: "Devpost",
    subtitle: `${h.organization_name ?? "Hackathon"} · ${h.displayed_location?.location ?? "Online"}`,
    summary: [h.submission_period_dates, h.time_left_to_submission].filter(Boolean).join(" · "),
    tags: (h.themes ?? []).map((t: any) => t.name).slice(0, 4),
    badge: h.open_state === "open" ? "open now" : "upcoming", stat: strip(h.prize_amount ?? "") || undefined,
  }));
};

/** GitHub: open "good first issue" tickets, newest first, so a beginner can make a real contribution today. */
export const issues: FeedFn = async ({ q, topic, signal }) => {
  const query = `label:"good first issue" state:open is:issue no:assignee ${topic ? `language:${topic} ` : ""}${q}`.trim();
  const d = await getJson<any>(`https://api.github.com/search/issues?q=${enc(query)}&sort=created&order=desc&per_page=30`, signal);
  return (d.items ?? []).map((i: any): FeedItem => ({
    id: `ghi:${i.id}`, title: i.title, url: i.html_url, source: "GitHub", date: i.created_at,
    subtitle: String(i.repository_url ?? "").split("/repos/")[1] ?? "",
    summary: short(strip(i.body ?? ""), 180), tags: (i.labels ?? []).map((l: any) => l.name).slice(0, 3),
    stat: `${i.comments} comments`, score: i.comments, badge: "good first issue",
  }));
};

/** GitHub: actively maintained repositories worth studying or contributing to. */
export const repos: FeedFn = async ({ q, topic, signal }) => {
  const query = `${q || "stars:>300"}${q ? " stars:>50" : ""} pushed:>${daysAgo(14)}${topic ? ` language:${topic}` : ""}`;
  const d = await getJson<any>(`https://api.github.com/search/repositories?q=${enc(query)}&sort=stars&order=desc&per_page=30`, signal);
  return (d.items ?? []).map((r: any): FeedItem => ({
    id: `ghr:${r.id}`, title: r.full_name, url: r.html_url, source: "GitHub", date: r.pushed_at,
    subtitle: [r.language, r.license?.spdx_id].filter(Boolean).join(" · "), summary: short(r.description ?? "", 200),
    tags: (r.topics ?? []).slice(0, 4), score: r.stargazers_count, stat: `★ ${fmt(r.stargazers_count)}`,
  }));
};

/** DEV Community: this week's top tutorials and career posts. */
export const articles: FeedFn = async ({ topic, signal }) => {
  const d = await getJson<any[]>(`https://dev.to/api/articles?per_page=30&top=7${topic ? `&tag=${enc(topic)}` : ""}`, signal);
  return d.map((a): FeedItem => ({
    id: `dev:${a.id}`, title: a.title, url: a.url, source: "DEV", date: a.published_at,
    subtitle: `${a.user?.name ?? ""} · ${a.reading_time_minutes ?? 1} min read`, summary: short(a.description ?? "", 200),
    tags: Array.isArray(a.tag_list) ? a.tag_list.slice(0, 4) : String(a.tag_list ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 4),
    score: a.public_reactions_count, stat: `♥ ${a.public_reactions_count}`,
  }));
};

/** Hacker News (Algolia): what the tech world discussed this week. */
export const news: FeedFn = async ({ q, topic, signal }) => {
  const tag = topic === "ask_hn" || topic === "show_hn" ? topic : "story";
  const since = Math.floor((Date.now() - 7 * 864e5) / 1000);
  const d = await getJson<any>(`https://hn.algolia.com/api/v1/search_by_date?tags=${tag}&hitsPerPage=40&numericFilters=${enc(`created_at_i>${since},points>5`)}${q ? `&query=${enc(q)}` : ""}`, signal);
  return (d.hits ?? []).filter((h: any) => h.title).map((h: any): FeedItem => ({
    id: `hn:${h.objectID}`, title: h.title, source: "Hacker News", date: h.created_at, subtitle: `by ${h.author}`,
    url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, score: h.points,
    stat: `▲ ${h.points} · ${h.num_comments ?? 0} comments`,
    action: { label: "Discussion", url: `https://news.ycombinator.com/item?id=${h.objectID}` },
  }));
};

/** OpenAlex: newly published open-access research, with legal PDF links. */
export const papers: FeedFn = async ({ q, topic, signal }) => {
  const term = [topic, q].filter(Boolean).join(" ") || "education";
  const d = await getJson<any>(`https://api.openalex.org/works?search=${enc(term)}&filter=${enc(`open_access.is_oa:true,from_publication_date:${daysAgo(365)}`)}&sort=publication_date:desc&per-page=25`, signal);
  return (d.results ?? []).map((w: any): FeedItem => {
    const inv: Record<string, number[]> = w.abstract_inverted_index ?? {};
    const abs = Object.entries(inv).flatMap(([word, pos]) => pos.map((i) => [i, word] as const)).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(" ");
    const pdf = w.best_oa_location?.pdf_url as string | undefined;
    return {
      id: `oa:${String(w.id).split("/").pop()}`, title: w.title ?? "Untitled", url: w.doi ?? w.id, source: "OpenAlex", date: w.publication_date,
      subtitle: [(w.authorships ?? []).slice(0, 3).map((a: any) => a.author?.display_name).filter(Boolean).join(", "), w.primary_location?.source?.display_name].filter(Boolean).join(" · "),
      summary: short(abs, 230), badge: "open access", score: w.cited_by_count, stat: `${w.cited_by_count} citations`,
      action: pdf ? { label: "PDF", url: pdf } : undefined,
    };
  });
};

/** Open Library + Internet Archive: books you can read or borrow free online. */
export const books: FeedFn = async ({ q, topic, signal }) => {
  const query = q ? `${q}${topic ? ` subject:${topic}` : ""}` : `subject:${topic || "science"}`;
  const d = await getJson<any>(`https://openlibrary.org/search.json?q=${enc(query)}&has_fulltext=true&limit=30&fields=key,title,author_name,first_publish_year,ia,subject`, signal);
  return (d.docs ?? []).map((b: any): FeedItem => ({
    id: `ol:${b.key}`, title: b.title, url: `https://openlibrary.org${b.key}`, source: "Open Library",
    subtitle: (b.author_name ?? []).slice(0, 2).join(", "), tags: (b.subject ?? []).slice(0, 3),
    stat: b.first_publish_year ? `First published ${b.first_publish_year}` : undefined, badge: "free to read",
    action: b.ia?.[0] ? { label: "Read free", url: `https://archive.org/details/${b.ia[0]}` } : undefined,
  }));
};

/** Stack Exchange: live questions other students are asking right now (topic = site slug). */
export const doubts: FeedFn = async ({ q, topic, signal }) => {
  const site = topic || "stackoverflow", base = "https://api.stackexchange.com/2.3";
  const url = q ? `${base}/search/advanced?order=desc&sort=relevance&q=${enc(q)}&site=${site}&pagesize=30`
    : `${base}/questions?order=desc&sort=activity&site=${site}&pagesize=30`;
  const d = await getJson<any>(url, signal);
  return (d.items ?? []).map((i: any): FeedItem => ({
    id: `se:${site}:${i.question_id}`, title: decode(i.title), url: i.link, source: "Stack Exchange",
    date: new Date((i.last_activity_date ?? i.creation_date) * 1000).toISOString(),
    subtitle: `${i.answer_count} answers · score ${i.score}`, tags: (i.tags ?? []).slice(0, 4),
    badge: i.is_answered ? "answered" : "needs an answer", score: i.score,
  }));
};

/** Wikipedia: quick, cited explainers for any topic. */
export const explainers: FeedFn = async ({ q, topic, signal }) => {
  const term = [topic, q].filter(Boolean).join(" ") || "study skills";
  const d = await getJson<any>(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${enc(term)}&gsrlimit=15&gsrnamespace=0&prop=extracts|info&exintro=1&explaintext=1&exlimit=max&inprop=url&format=json&formatversion=2&origin=*`, signal);
  return ((d.query?.pages ?? []) as any[]).sort((a, b) => a.index - b.index).map((p): FeedItem => ({
    id: `wp:${p.pageid}`, title: p.title, url: p.fullurl, source: "Wikipedia", summary: short(p.extract ?? "", 260), badge: "explainer",
  }));
};

/** Cards from the Studify backend (jobs, internships, courses, skills in demand): real posting dates, matched to the student's own skills.
 *  Without a backend, `fallback` (the browser-only feed) is used so the page still works. */
type LiveCard = { id: string; title: string; org: string; location: string; url: string; source: string; posted: string; summary: string; tags: string[]; stat: string; badge: string; match: number | null; matched: string[]; fresh: string };
export type NoticeFeedFn = FeedFn & { notice?: string };
export const backendFeed = (kind: "jobs" | "internships" | "courses" | "skills", skills: string[] = [], role = "", fallback?: FeedFn): NoticeFeedFn => {
  const fn: NoticeFeedFn = async ({ q, topic, signal }) => {
  fn.notice = "";
  if (!api.isConfigured) {
    if (fallback) return fallback({ q, topic, signal });
    if (kind === "courses") {
      const t = encodeURIComponent([topic, q || role].filter(Boolean).join(" ") || "programming");
      return [{ id: "link:swayam", title: "Find courses on SWAYAM", url: `https://swayam.gov.in/search_courses?searchText=${t}`, source: "SWAYAM", summary: "Free courses from Indian institutes." }];
    }
    throw new Error("This live feed needs the Studify backend to be connected.");
  }
  const term = [topic, q || role].filter(Boolean).join(" ").trim();
  // Courses must always suggest something, even if the live sources fail or return nothing.
  const courseLinks = (): FeedItem[] => {
    if (kind !== "courses") return [];
    const t = encodeURIComponent(term || skills[0] || "programming");
    return [
      ["SWAYAM / NPTEL", `https://swayam.gov.in/search_courses?searchText=${t}`],
      ["Coursera", `https://www.coursera.org/search?query=${t}`],
      ["YouTube", `https://www.youtube.com/results?search_query=${t}+full+course`],
    ].map(([source, url]) => ({ id: `link:${source}`, title: `${decodeURIComponent(t)} courses on ${source}`, url, source, summary: "Open the search results on this site." }));
  };
  let d: { results: LiveCard[]; errors?: { source: string }[]; stale_sources?: string[] } | null | undefined;
  try {
    d = await api.get(`/library/live/?${new URLSearchParams({ kind, q: term, skills: skills.slice(0, 12).join(",") })}`);
  } catch (error) {
    if (kind !== "courses") throw error;
    fn.notice = "Live courses are unavailable right now. Here are direct course searches.";
    return courseLinks();
  }
  if (kind === "courses" && !d?.results?.length) return courseLinks();
  const down = (d?.errors ?? []).map((e) => e.source);
  if (down.length) fn.notice = `${down.join(", ")} ${down.length > 1 ? "are" : "is"} not answering right now. Showing results from the other sources.`;
  else if (d?.stale_sources?.length) fn.notice = "Some results come from a copy saved a little while ago.";
  return (d?.results ?? []).filter((c) => c.url).map((c): FeedItem => ({
    id: c.id, title: c.title, url: c.url, source: c.source, date: c.posted || undefined, subtitle: [c.org, c.location].filter(Boolean).join(" · ") || undefined,
    summary: c.summary, tags: c.tags, badge: c.badge || undefined, stat: c.stat || undefined, match: c.match, matched: c.matched, fresh: c.fresh,
  }));
  };
  return fn;
};
