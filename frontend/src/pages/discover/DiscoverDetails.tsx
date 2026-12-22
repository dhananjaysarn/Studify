import ThemedSelect from "../../components/ui/ThemedSelect";
import { Bookmark, CheckCircle2, ExternalLink } from "lucide-react";
import Modal from "../../components/Modal";
import { Badge, EligibilityBadge, openExternalUrl } from "../../components/ui";
import { getExternalActionLabel } from "../../data/labels";
import { type ApplicationStatus } from "../../types";
import { statuses } from "./useDiscoverPage";
import { type DiscoverPage } from "./useDiscoverPage";

export default function DiscoverDetails({ pg }: { pg: DiscoverPage }) {
  const { toggleOpportunitySaved, updateApplicationStatus, selected, setSelected } = pg;
  return (
    <>
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title ?? "Opportunity Detail"} description={selected?.organization}>
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="indigo">{selected.type}</Badge>
              <EligibilityBadge match={selected.eligibilityMatch} />
              <Badge tone="emerald">{selected.match}% Match</Badge>
              <Badge tone="slate">{selected.mode}</Badge>
              {selected.level && <Badge tone="slate">{selected.level}</Badge>}
            </div>

            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">{selected.description}</p>

            <div className="p-4 border-b border-[var(--color-border-soft)] mt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">Profile Match Breakdown</p>
              <p className="mt-1 text-xs text-[var(--color-primary)] leading-5">{selected.reason}</p>

              {selected.whyMatches && selected.whyMatches.length > 0 && (
                <div className="mt-2.5 space-y-1">
                  <p className="text-[11px] font-semibold text-emerald-800 uppercase">Qualifying Strengths:</p>
                  {selected.whyMatches.map((item) => (
                    <p key={item} className="flex items-center gap-1.5 text-xs text-emerald-700">
                      <CheckCircle2 size={13} className="shrink-0 text-emerald-600" /> {item}
                    </p>
                  ))}
                </div>
              )}

              {selected.missingRequirements && selected.missingRequirements.length > 0 && (
                <div className="mt-2.5 space-y-1">
                  <p className="text-[11px] font-semibold text-amber-800 uppercase">Missing / Verification Items:</p>
                  {selected.missingRequirements.map((item) => (
                    <p key={item} className="text-xs text-amber-700">
                      ⚠ {item}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 border-b border-[var(--color-border-soft)]">
                <span className="text-[var(--color-text-muted)] font-medium">Eligibility Benchmark</span>
                <p className="mt-1 font-semibold text-[var(--color-text)]">{selected.eligibility}</p>
              </div>
              <div className="p-3 border-b border-[var(--color-border-soft)]">
                <span className="text-[var(--color-text-muted)] font-medium">Deadline</span>
                <p className="mt-1 font-semibold text-[var(--color-text)]">{selected.deadline}</p>
              </div>
              <div className="p-3 border-b border-[var(--color-border-soft)]">
                <span className="text-[var(--color-text-muted)] font-medium">Location</span>
                <p className="mt-1 font-semibold text-[var(--color-text)]">
                  {selected.location} ({selected.mode})
                </p>
              </div>
              {selected.amount && (
                <div className="p-3 border-b border-[var(--color-border-soft)]">
                  <span className="text-[var(--color-text-muted)] font-medium">Award / Benefit</span>
                  <p className="mt-1 font-semibold text-[var(--color-text)]">{selected.amount}</p>
                </div>
              )}
              {selected.benefits && !selected.amount && (
                <div className="p-3 border-b border-[var(--color-border-soft)]">
                  <span className="text-[var(--color-text-muted)] font-medium">Benefits</span>
                  <p className="mt-1 font-semibold text-[var(--color-text)]">{selected.benefits}</p>
                </div>
              )}
              {selected.duration && (
                <div className="p-3 border-b border-[var(--color-border-soft)]">
                  <span className="text-[var(--color-text-muted)] font-medium">Duration</span>
                  <p className="mt-1 font-semibold text-[var(--color-text)]">{selected.duration}</p>
                </div>
              )}
            </div>

            {selected.requirements.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">Application Requirements</p>
                <ul className="mt-1.5 space-y-1">
                  {selected.requirements.map((req) => (
                    <li key={req} className="text-xs text-[var(--color-text-secondary)]">
                      • {req}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selected.syllabus && selected.syllabus.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">Curriculum Modules</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selected.syllabus.map((unit) => (
                    <Badge key={unit} tone="indigo">
                      {unit}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[var(--color-border-soft)] pt-3">
              <span className="text-xs text-[var(--color-text-secondary)]">Track application status:</span>
              <ThemedSelect
                value={selected.applicationStatus}
                onChange={(e) => updateApplicationStatus(selected.id, e.target.value as ApplicationStatus)}
                className="rounded-lg border border-[var(--color-border)] px-2 py-1 text-xs font-medium text-[var(--color-text)] outline-none"
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </ThemedSelect>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                onClick={() => {
                  toggleOpportunitySaved(selected.id);
                  setSelected(null);
                }}
                className="text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)] hover:underline"
              >
                <Bookmark size={14} />
                {selected.applicationStatus === "Saved" ? "Remove from Saved" : "Save Opportunity"}
              </button>

              {selected.officialUrl ? (
                <button onClick={() => openExternalUrl(selected.officialUrl)} className="text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)] hover:underline">
                  {getExternalActionLabel(selected.type)} <ExternalLink size={14} />
                </button>
              ) : (
                <span className="text-[11px] text-[var(--color-text-muted)]">Official link unavailable</span>
              )}
            </div>

            <p className="text-[11px] text-[var(--color-text-muted)]">Note: Clicking will safely open the official portal in a new tab. Verify eligibility on official provider website.</p>
          </div>
        )}
      </Modal>
    </>
  );
}
