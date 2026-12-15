import ThemedSelect from "./ui/ThemedSelect";
import { useState } from "react";
import { searchJobs, type Job } from "../services/library";
import { logSignal } from "../store/studyProfile";

const COUNTRIES: [string, string][] = [["in", "India"], ["us", "United States"], ["gb", "United Kingdom"], ["ca", "Canada"], ["au", "Australia"]];

export default function LiveJobs({ defaultQuery = "" }: { defaultQuery?: string }) {
  const [q, setQ] = useState(defaultQuery);
  const [country, setCountry] = useState("in");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [msg, setMsg] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("studify_saved_jobs") ?? "[]"); } catch { return []; } });
  async function go() {
    setMsg("Loading…"); setNotes("");
    try {
      const r = await searchJobs(q.trim(), country);
      setJobs(r.results); setMsg(r.results.length ? "" : "No openings found. Try a broader search.");
      const bits = [r.errors.length ? `Some boards didn't respond: ${r.errors.map((e) => e.source).join(", ")}.` : "", r.stale_sources?.length ? `Showing earlier results for ${r.stale_sources.join(", ")}.` : ""].filter(Boolean);
      setNotes(bits.join(" ")); logSignal("job_search", q);
    } catch (e) { setMsg((e as { status?: number })?.status === 429 ? "You're searching very quickly. Please wait a minute." : e instanceof Error && e.message.includes("backend") ? e.message : "Couldn't reach the jobs sources. Try again shortly."); }
  }
  function toggle(id: string) { const n = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]; setSaved(n); try { localStorage.setItem("studify_saved_jobs", JSON.stringify(n)); } catch { /* ignore */ } }
  return (
    <section className="mb-6 rounded-2xl border p-4">
      <h3 className="font-semibold">Live job & internship openings</h3>
      <p className="text-xs opacity-70">Remotive and Arbeitnow, plus Adzuna (India and more) when your admin adds its free key.</p>
      <div className="mt-2 flex flex-wrap gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} placeholder="e.g. react intern" className="min-w-0 flex-1 rounded-xl border bg-transparent px-3 py-2 text-sm" />
        <ThemedSelect value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country" className="rounded-xl border bg-transparent px-3 py-2 text-sm">{COUNTRIES.map(([c, l]) => <option key={c} value={c}>{l}</option>)}</ThemedSelect>
        <button onClick={go} className="rounded-xl bg-[var(--color-primary)] px-4 text-sm text-white">Search</button></div>
      {msg && <p className="mt-2 text-sm">{msg}</p>}{notes && <p className="mt-1 text-xs text-amber-700">{notes}</p>}
      <ul className="mt-3 space-y-2">{jobs.map((j) => (
        <li key={j.id} className="rounded-xl border p-3 text-sm"><p className="font-medium">{j.title}</p><p className="text-xs opacity-70">{[j.company, j.location, j.posted, j.source].filter(Boolean).join(" · ")}</p>
          <div className="mt-1 flex gap-3 text-xs">{j.url && <a className="underline" href={j.url} target="_blank" rel="noopener noreferrer">Apply on source</a>}<button onClick={() => toggle(j.id)}>{saved.includes(j.id) ? "★ Saved" : "☆ Save"}</button></div></li>))}</ul>
    </section>
  );
}
