import ThemedSelect from "../../components/ui/ThemedSelect";
import { ExternalLink } from "lucide-react";
import Card from "../../components/Card";
import { Badge, EmptyState, openExternalUrl } from "../../components/ui";
import { getExternalActionLabel } from "../../data/labels";
import { type ApplicationStatus } from "../../types";
import { statuses } from "./useDiscoverPage";
import { type DiscoverPage } from "./useDiscoverPage";

export default function DiscoverTracker({ pg }: { pg: DiscoverPage }) {
  const { opportunities, updateApplicationStatus, setTrackerView, setSelected, tracked } = pg;
  return (
    <>
      <section className="space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">APPLICATION TRACKER</p>
        <h2 className="text-lg font-semibold text-[var(--color-text)]">Track your submissions, interviews, and saved opportunities</h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-6">
          {["Saved", "Interested", "Applied", "Interview"].map((status) => (
            <Card key={status} className="p-3.5">
              <p className="text-xs text-[var(--color-text-muted)]">{status}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-text)]">{opportunities.filter((o) => o.applicationStatus === status).length}</p>
            </Card>
          ))}
        </div>

        {tracked.length ? (
          <div className="space-y-3">
            {tracked.map((item) => (
              <Card key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone="indigo">{item.type}</Badge>
                    <h3 className="font-semibold text-[var(--color-text)]">{item.title}</h3>
                  </div>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    {item.organization} · Deadline: <strong>{item.deadline || "See official site"}</strong> · Mode: {item.mode}
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-primary)] font-medium">
                    Match: {item.match}% · {item.reason}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                    {item.lastVerified ? `Last verified: ${item.lastVerified}` : "Not verified yet. Always confirm deadline and eligibility on the official site."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="text-xs text-[var(--color-text-secondary)]">
                    Status:
                    <ThemedSelect
                      value={item.applicationStatus}
                      onChange={(e) => updateApplicationStatus(item.id, e.target.value as ApplicationStatus)}
                      className="ml-1 rounded-lg border border-[var(--color-border)] px-2 py-1 text-xs font-medium text-[var(--color-text)] outline-none"
                      aria-label={`Update status for ${item.title}`}
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </ThemedSelect>
                  </label>

                  {item.officialUrl ? (
                    <button onClick={() => openExternalUrl(item.officialUrl)} className="text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)] hover:underline">
                      {getExternalActionLabel(item.type)} <ExternalLink size={12} />
                    </button>
                  ) : (
                    <span className="text-xs text-[var(--color-text-muted)]">Official link unavailable</span>
                  )}

                  <button onClick={() => setSelected(item)} className="text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)] hover:underline">
                    Details
                  </button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No tracked applications yet"
            description="Save or update any opportunity's status to 'Saved', 'Applied', or 'Interview' to track it here."
            action={
              <button onClick={() => setTrackerView(false)} className="text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)] hover:underline">
                Browse Opportunities
              </button>
            }
          />
        )}
      </section>
    </>
  );
}
