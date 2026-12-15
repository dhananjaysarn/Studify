import { CalendarDays, ExternalLink, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { HACKATHON_STATUSES, daysLeftText, errorText, teamApi, type Hackathon, type HackathonStatus, type TeamProject } from "../../services/teamwork";

const field = "rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]";

export default function HackathonTab({ project }: { project: TeamProject }) {
  const [items, setItems] = useState<Hackathon[]>([]);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [url, setUrl] = useState("");
  const [deadline, setDeadline] = useState("");

  const load = useCallback(async () => {
    try { setItems(await teamApi.hackathons(project.id)); setError(""); } catch (e) { setError(errorText(e)); }
  }, [project.id]);
  useEffect(() => { void load(); }, [load]);

  async function act(action: () => Promise<unknown>) {
    try { setError(""); await action(); await load(); } catch (e) { setError(errorText(e)); }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-[1.5fr_1fr_1.5fr_auto_auto]">
        <input aria-label="Hackathon name" placeholder="Hackathon name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        <input aria-label="Organizer" placeholder="Organizer" value={organizer} onChange={(e) => setOrganizer(e.target.value)} className={field} />
        <input aria-label="Hackathon link" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} className={field} />
        <input aria-label="Submission deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={field} />
        <button type="button" disabled={!name.trim()} className="rounded-lg bg-[var(--color-primary)] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          onClick={() => void act(async () => { await teamApi.addHackathon({ project: project.id, name: name.trim(), organizer: organizer.trim(), url: url.trim(), deadline: deadline || null }); setName(""); setOrganizer(""); setUrl(""); setDeadline(""); })}>Add hackathon</button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">{error}</p>}
      {items.length === 0 && <p className="rounded-xl border border-dashed p-4 text-sm opacity-70">No hackathons yet. Add the ones your team wants to join and track registration and submission.</p>}
      <ul className="space-y-2" aria-label="Hackathons">
        {items.map((h) => {
          const left = daysLeftText(h.deadline);
          return (
            <li key={h.id} className="space-y-2 rounded-xl border border-[var(--color-border)] p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{h.name}</span>
                {h.organizer && <span className="text-[11px] opacity-70">by {h.organizer}</span>}
                {h.deadline && <span className="inline-flex items-center gap-1 text-[11px] opacity-80"><CalendarDays size={11} aria-hidden="true" />{h.deadline} · {left}</span>}
                {h.url && <a href={h.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-[11px] text-[var(--color-primary)] underline">Open page<ExternalLink size={11} aria-hidden="true" /></a>}
                <select aria-label={`Status of ${h.name}`} value={h.status} onChange={(e) => void act(() => teamApi.updateHackathon(h.id, { status: e.target.value as HackathonStatus }))} className={`${field} ml-auto !py-1 text-xs`}>
                  {HACKATHON_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <button type="button" aria-label={`Delete ${h.name}`} className="text-red-500" onClick={() => { if (confirm(`Delete "${h.name}"?`)) void act(() => teamApi.deleteHackathon(h.id)); }}><Trash2 size={14} aria-hidden="true" /></button>
              </div>
              <textarea aria-label={`Notes for ${h.name}`} rows={2} placeholder="Notes: theme, rules, who does what, submission link…" defaultValue={h.notes} onBlur={(e) => { if (e.target.value !== h.notes) void act(() => teamApi.updateHackathon(h.id, { notes: e.target.value })); }} className={`${field} w-full text-xs`} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
