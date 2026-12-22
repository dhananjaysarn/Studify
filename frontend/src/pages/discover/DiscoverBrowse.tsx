import OpportunityCard from "./OpportunityCard";
import ThemedSelect from "../../components/ui/ThemedSelect";
import { Search, X } from "lucide-react";
import Card from "../../components/Card";
import { EmptyState } from "../../components/ui";
import { filters } from "./useDiscoverPage";
import { type DiscoverPage } from "./useDiscoverPage";

export default function DiscoverBrowse({ pg }: { pg: DiscoverPage }) {
  const { opportunities, toggleOpportunitySaved, query, setQuery, filter, setFilter, mode, setMode, levelFilter, setLevelFilter, sort, setSort, setSelected, results } = pg;
  return (
    <>
      <>
        <section className="mb-6">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="flex-1 relative">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search opportunities, organisations, or skills (e.g. React, Docker, AICTE)..."
                className="w-full pl-9 rounded-lg border border-[var(--color-border)] py-2 outline-none"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:underline">
                  <X size={15} />
                </button>
              )}
            </div>

            <ThemedSelect aria-label="Filter by mode" value={mode} onChange={(e) => setMode(e.target.value)} className="w-auto rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs outline-none">
              <option>All modes</option>
              <option>Remote</option>
              <option>Hybrid</option>
              <option>On-site</option>
            </ThemedSelect>

            <ThemedSelect
              aria-label="Filter by level"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="w-auto rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs outline-none"
            >
              <option>All levels</option>
              <option>Entry</option>
              <option>Intermediate</option>
              <option>Foundational</option>
            </ThemedSelect>

            <ThemedSelect
              aria-label="Sort opportunities"
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="w-auto rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs outline-none"
            >
              <option value="relevance">Sort: Highest Match</option>
              <option value="deadline">Sort: Deadline</option>
              <option value="newest">Sort: Recently Added</option>
            </ThemedSelect>
          </div>

          <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium transition ${
                  filter === item ? "text-[var(--color-primary)] border-b-2 border-[var(--color-primary)]" : "text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
                }`}
              >
                {item === "All" ? "All Categories" : `${item}s`}
              </button>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-4 xl:grid-cols-4 mb-8">
          {[
            ["Recommended", `${opportunities.length}`, "Matched to profile"],
            ["Saved", `${opportunities.filter((o) => o.applicationStatus === "Saved").length}`, "Keep preparing"],
            ["Applied / In progress", `${opportunities.filter((o) => o.applicationStatus === "Applied" || o.applicationStatus === "Interview").length}`, "Active applications"],
            ["Courses Available", `${opportunities.filter((o) => o.type === "Course").length}`, "First-class tracks"],
          ].map(([title, value, note]) => {
            return (
              <Card key={title} className="p-4">
                <p className="text-xs text-[var(--color-text-muted)]">{title}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--color-text)]">{value}</p>
                <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{note}</p>
              </Card>
            );
          })}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">DISCOVERY FEED</p>
              <h2 className="mt-0.5 text-lg font-semibold text-[var(--color-text)]">{filter === "All" ? "Opportunities Matched for You" : `${filter}s`}</h2>
            </div>
            <span className="text-xs text-[var(--color-text-muted)]">{results.length} available</span>
          </div>

          {results.length ? (
            <div className="grid gap-4 xl:grid-cols-2">
              {results.map((item) => (
                <OpportunityCard key={item.id} item={item} onOpen={() => setSelected(item)} onSave={() => toggleOpportunitySaved(item.id)} />
              ))}
            </div>
          ) : (
            <EmptyState title="No matching opportunities" description="Try broadening your category, mode, level, or search keyword." />
          )}
        </section>
      </>
    </>
  );
}
