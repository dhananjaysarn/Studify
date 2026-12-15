import { Check, Mail, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { errorText, teamApi, type Invite, type TeamProject } from "../../services/teamwork";
import ProjectWorkspace from "./ProjectWorkspace";

/** Invitations, projects shared with me, and the open project workspace. */
export default function TeamHub({ selected, onSelect, refreshKey }: { selected: number | null; onSelect: (id: number | null) => void; refreshKey: number }) {
  const [shared, setShared] = useState<TeamProject[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [all, inv] = await Promise.all([teamApi.projects(), teamApi.myInvites()]);
      setShared(all.filter((p) => p.role === "member")); setInvites(inv); setError("");
    } catch (e) { setError(errorText(e)); }
  }, []);
  useEffect(() => { void load(); }, [load, refreshKey]);

  async function answer(inv: Invite, accept: boolean) {
    try { await teamApi.answerInvite(inv.id, accept); await load(); if (accept) onSelect(inv.project); }
    catch (e) { setError(errorText(e)); }
  }

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">{error}</p>}

      {invites.length > 0 && (
        <section aria-label="Project invitations" className="space-y-2 rounded-2xl border border-[var(--color-primary)] p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Mail size={15} />You have {invites.length} project {invites.length === 1 ? "invitation" : "invitations"}</h2>
          {invites.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span><strong>{i.invited_by_detail.name}</strong> invited you to <strong>{i.project_name}</strong></span>
              <button type="button" onClick={() => void answer(i, true)} className="ml-auto rounded-lg bg-[var(--color-primary)] px-3 py-1 text-xs font-medium text-white"><Check size={12} className="mr-1 inline" />Accept</button>
              <button type="button" onClick={() => void answer(i, false)} className="rounded-lg border px-3 py-1 text-xs"><X size={12} className="mr-1 inline" />Decline</button>
            </div>
          ))}
        </section>
      )}

      {shared.length > 0 && (
        <section aria-label="Shared with me" className="space-y-2">
          <h2 className="text-base font-semibold">Shared with me ({shared.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {shared.map((p) => (
              <div key={p.id} className="rounded-xl border border-[var(--color-border)] p-4 text-sm">
                <p className="font-medium">{p.name}</p>
                <p className="text-xs opacity-70">Owner: {p.owner.name} · {p.task_done}/{p.task_total} tasks · {p.progress}%</p>
                <button type="button" onClick={() => onSelect(p.id)} className="mt-2 rounded-lg border px-3 py-1 text-xs">Open workspace</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {selected !== null && <ProjectWorkspace key={selected} projectId={selected} onClose={() => onSelect(null)} onChanged={() => void load()} />}
    </div>
  );
}
