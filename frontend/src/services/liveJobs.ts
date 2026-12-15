export type LiveJob = { id: string; title: string; company: string; category: string; url: string; posted: string; location: string; source: string };

/** Remotive and Arbeitnow public job APIs: free, no key. Real postings only; a failing source is skipped. */
export async function fetchJobs(query: string): Promise<LiveJob[]> {
  const q = query.trim().toLowerCase();
  const [remotive, arbeit] = await Promise.allSettled([
    fetch(`https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=12`).then((r) => { if (!r.ok) throw new Error(); return r.json(); }),
    fetch("https://www.arbeitnow.com/api/job-board-api").then((r) => { if (!r.ok) throw new Error(); return r.json(); }),
  ]);
  const out: LiveJob[] = [];
  if (remotive.status === "fulfilled") for (const j of remotive.value.jobs ?? []) out.push({ id: `r${j.id}`, title: j.title, company: j.company_name, category: j.category, url: j.url, posted: (j.publication_date ?? "").slice(0, 10), location: j.candidate_required_location || "Remote", source: "Remotive" });
  if (arbeit.status === "fulfilled") for (const j of arbeit.value.data ?? []) {
    if (q && !`${j.title} ${(j.tags ?? []).join(" ")}`.toLowerCase().includes(q)) continue;
    out.push({ id: `a${j.slug}`, title: j.title, company: j.company_name, category: (j.tags ?? [])[0] ?? "", url: j.url, posted: j.created_at ? new Date(j.created_at * 1000).toISOString().slice(0, 10) : "", location: j.location || (j.remote ? "Remote" : ""), source: "Arbeitnow" });
  }
  if (!out.length && remotive.status === "rejected" && arbeit.status === "rejected") throw new Error("Jobs sources unreachable");
  return out.slice(0, 20);
}
