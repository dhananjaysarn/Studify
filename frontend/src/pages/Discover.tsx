import ThemedSelect from "../components/ui/ThemedSelect";
import OfficialSources from "../components/OfficialSources";
import PageAICard from "../components/PageAICard";
import LiveJobs from "../components/LiveJobs";
import {
  ArrowRight, Bookmark, BookOpen, BriefcaseBusiness, CalendarDays, CheckCircle2,
  ExternalLink, Filter, MapPin, Search, Sparkles, Trophy, Award, GraduationCap, X,
} from "lucide-react";
import { useMemo, useState } from "react";
import Card from "../components/Card";
import { HeroCarousel, type HeroCarouselItem } from "../components/ui/hero-carousel";
import Modal from "../components/Modal";
import { Badge, Button, EligibilityBadge, EmptyState, openExternalUrl, SectionHeading } from "../components/ui";
import { getExternalActionLabel } from "../data/labels";
import { useAppContext } from "../context/AppContext";
import type { ApplicationStatus, Opportunity, OpportunityType } from "../types";

const filters: ("All" | OpportunityType)[] = [
  "All",
  "Scholarship",
  "Hackathon",
  "Competition",
  "Course",
  "Internship",
  "Job",
  "Certification",
];

const statuses: ApplicationStatus[] = [
  "Saved",
  "Interested",
  "Applied",
  "Interview",
  "Selected",
  "Rejected",
  "Expired",
];

const FEATURED_IMAGE_BY_TYPE: Record<string, string> = {
  Internship: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80",
  Job: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=900&q=80",
  Scholarship: "https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?auto=format&fit=crop&w=900&q=80",
  Hackathon: "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?auto=format&fit=crop&w=900&q=80",
  Competition: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80",
  Certification: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=80",
  Course: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
};

export default function Discover() {
  const { opportunities, toggleOpportunitySaved, updateApplicationStatus, student, career } = useAppContext();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [mode, setMode] = useState("All modes");
  const [levelFilter, setLevelFilter] = useState("All levels");
  const [sort, setSort] = useState<"relevance" | "deadline" | "newest">("relevance");
  const [trackerView, setTrackerView] = useState(false);
  const [selected, setSelected] = useState<Opportunity | null>(null);

  const results = useMemo(() => {
    let items = opportunities.filter((item) => {
      const matchFilter = filter === "All" || item.type === filter;
      const matchMode = mode === "All modes" || item.mode === mode;
      const matchLevel = levelFilter === "All levels" || (item.level && item.level.toLowerCase().includes(levelFilter.toLowerCase()));
      const matchQuery = `${item.title} ${item.organization} ${item.skills.join(" ")} ${item.type} ${item.description}`.toLowerCase().includes(query.toLowerCase());
      return matchFilter && matchMode && matchLevel && matchQuery;
    });

    if (sort === "relevance") {
      const roleWords = (career.role || student.targetRole || "").toLowerCase().split(/[\s-]+/);
      items = [...items].sort((a, b) => {
        const aMatchesRole = roleWords.some((w) => `${a.title} ${a.reason}`.toLowerCase().includes(w));
        const bMatchesRole = roleWords.some((w) => `${b.title} ${b.reason}`.toLowerCase().includes(w));
        if (aMatchesRole && !bMatchesRole) return -1;
        if (!aMatchesRole && bMatchesRole) return 1;
        return b.match - a.match;
      });
    }
    if (sort === "deadline") {
      items = [...items].sort((a, b) => a.deadline.localeCompare(b.deadline));
    }
    if (sort === "newest") {
      items = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return items;
  }, [filter, mode, levelFilter, opportunities, query, sort, career.role, student.targetRole]);

  const tracked = opportunities.filter((o) => o.applicationStatus !== "New");

  const featuredCarouselItems: HeroCarouselItem[] = useMemo(() => {
    return [...opportunities]
      .sort((a, b) => b.match - a.match)
      .slice(0, 6)
      .map((item, i) => ({
        id: item.id,
        title: `${item.title}\n${item.organization}`,
        image: [
          "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
          "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80",
        ][i % 6],
        credit: item.organization,
        meta: [item.deadline, item.location, item.mode],
        accent: ["#7b61ff","#ff4114","#00c8ff","#e5231b","#2f7bff","#ff2f9c"][i % 6],
      }));
  }, [opportunities]);






  return (
    <div className="space-y-8">
      <LiveJobs />
      <OfficialSources group="scholarships" />
      <PageAICard title="AI Opportunity Guide" items={[
        { label: "Best matches for me", q: "Based on my course, skills and target role, which types of opportunities should I apply to first?", format: "flash_notes" },
        { label: "Prepare for a hackathon", q: "How do I prepare for my first hackathon? Give a checklist.", format: "steps" },
        { label: "Scholarship tips", q: "How do I write a strong scholarship application? Give a short guide.", format: "flash_notes" },
        { label: "Internship cold email", q: "Write a short internship application email for my target role using my profile.", format: "short" },
        { label: "Quiz: application readiness", q: "Quiz me on how to apply for internships.", format: "quiz" }]} />
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--color-primary)]" data-letters>
            Discover
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--color-text)] sm:text-4xl">
            Opportunities that fit your journey
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--color-text-secondary)]">
            Explore scholarships, hackathons, competitions, courses, internships, jobs, and certifications matched to your profile as a {student.level} student targeting {career.role}.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTrackerView(!trackerView)} className={`text-xs font-medium transition ${trackerView ? "text-[var(--color-primary)]" : "text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"}`}>
            {trackerView ? "Browse Opportunities" : "Application Tracker"}
          </button>
        </div>
      </section>

      <section className="mt-4">
        <div className="mb-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">TOP MATCHES THIS WEEK</p>
          <h2 className="mt-0.5 text-lg font-semibold text-[var(--color-text)]">Your highest-fit opportunities</h2>
        </div>
        <div className="h-[48rem] w-full">
          <HeroCarousel
            items={featuredCarouselItems}
            brand="STUDIFY"
          />
        </div>
      </section>

      <div className="p-4 border-b border-[var(--color-border-soft)]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-6 w-6 items-center justify-center text-white"><Sparkles size={16} /></div>
            <div>
              <p className="text-xs font-bold text-[var(--color-primary)]">Personalized for Target Role: {career.role}</p>
              <p className="text-xs text-[var(--color-primary)]">Prioritizing React & Python internships, full-stack courses, and SIH hackathons.</p>
            </div>
          </div>
          <span className="text-xs font-medium text-[var(--color-text-secondary)]">
            {opportunities.length} total opportunities in database
          </span>
        </div>
      </div>

      {!trackerView ? (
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

              <ThemedSelect
                aria-label="Filter by mode"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-auto rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs outline-none"
              >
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
                    filter === item
                      ? "text-[var(--color-primary)] border-b-2 border-[var(--color-primary)]"
                      : "text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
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
              const metricCount = parseFloat(value);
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
                <h2 className="mt-0.5 text-lg font-semibold text-[var(--color-text)]">
                  {filter === "All" ? "Opportunities Matched for You" : `${filter}s`}
                </h2>
              </div>
              <span className="text-xs text-[var(--color-text-muted)]">{results.length} available</span>
            </div>

            {results.length ? (
              <div className="grid gap-4 xl:grid-cols-2">
                {results.map((item, i) => (
                  <OpportunityCard
                    key={item.id}
                    item={item}
                    onOpen={() => setSelected(item)}
                    onSave={() => toggleOpportunitySaved(item.id)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No matching opportunities"
                description="Try broadening your category, mode, level, or search keyword."
              />
            )}
          </section>
        </>
      ) : (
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
                    <p className="mt-1 text-xs text-[var(--color-primary)] font-medium">Match: {item.match}% · {item.reason}</p>
                    <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">{item.lastVerified ? `Last verified: ${item.lastVerified}` : "Not verified yet. Always confirm deadline and eligibility on the official site."}</p>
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
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </ThemedSelect>
                    </label>

                    {item.officialUrl ? (
                      <button
                        onClick={() => openExternalUrl(item.officialUrl)}
                        className="text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)] hover:underline"
                      >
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
      )}

      <div className="p-4 border-t border-[var(--color-border-soft)] mt-8">
        <p className="text-xs leading-5 text-amber-800">
          <strong>Official Verification Advisory:</strong> Studify provides intelligent match estimates based on your student profile and academic criteria. We do not process direct applications or issue binding eligibility guarantees. Always verify formal dates, prerequisites, and institutional guidelines on the official provider website before applying.
        </p>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title ?? "Opportunity Detail"}
        description={selected?.organization}
      >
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
                <p className="mt-1 font-semibold text-[var(--color-text)]">{selected.location} ({selected.mode})</p>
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
                    <li key={req} className="text-xs text-[var(--color-text-secondary)]">• {req}</li>
                  ))}
                </ul>
              </div>
            )}

            {selected.syllabus && selected.syllabus.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">Curriculum Modules</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selected.syllabus.map((unit) => (
                    <Badge key={unit} tone="indigo">{unit}</Badge>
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
                  <option key={s} value={s}>{s}</option>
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

            <p className="text-[11px] text-[var(--color-text-muted)]">
              Note: Clicking will safely open the official portal in a new tab. Verify eligibility on official provider website.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}

function OpportunityCard({
  item,
  onOpen,
  onSave,
}: {
  item: Opportunity;
  onOpen: () => void;
  onSave: () => void;
}) {
  const getIcon = () => {
    switch (item.type) {
      case "Hackathon":
      case "Competition":
        return Trophy;
      case "Course":
        return BookOpen;
      case "Scholarship":
        return GraduationCap;
      case "Certification":
        return Award;
      default:
        return BriefcaseBusiness;
    }
  };

  const Icon = getIcon();
  const saved = item.applicationStatus === "Saved";

  return (
    <Card className="p-5">
      <div className="flex gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center text-[var(--color-primary)]">
          <Icon size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[var(--color-text)] leading-snug">{item.title}</h3>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">{item.organization}</p>
            </div>
            <button
              type="button"
              aria-label={saved ? "Remove from saved" : "Save opportunity"}
              onClick={onSave}
              className={`rounded-lg p-1.5 transition ${
                saved ? "text-[var(--color-primary)]" : "text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
              }`}
            >
              <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="indigo">{item.type}</Badge>
            <Badge tone="slate">
              <MapPin size={11} className="mr-1 inline" />
              {item.location} · {item.mode}
            </Badge>
            <Badge tone="amber">
              <CalendarDays size={11} className="mr-1 inline" />
              {item.deadline || "See official site"}
            </Badge>
            <Badge tone="emerald">{item.match}% Match</Badge>
            <EligibilityBadge match={item.eligibilityMatch} />
          </div>

          <div className="mt-3 p-3 text-xs text-[var(--color-primary)] leading-snug border-t border-[var(--color-border-soft)] pt-3">
            <Sparkles size={13} className="mr-1.5 inline shrink-0" />
            <span>{item.reason}</span>
          </div>
          <p className="px-3 text-[11px] text-[var(--color-text-muted)]">{item.lastVerified ? `Last verified: ${item.lastVerified}` : "Not verified yet. Confirm deadline and eligibility on the official site."}</p>

          {item.skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {item.skills.slice(0, 4).map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-[10px] text-[var(--color-text-secondary)] border-b border-[var(--color-border-soft)]">
                  {skill}
                </span>
              ))}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border-soft)] pt-3">
            <button
              type="button"
              onClick={onOpen}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary)] hover:underline"
            >
              Check match & eligibility <ArrowRight size={13} />
            </button>

            {item.officialUrl ? (
              <button
                type="button"
                onClick={() => openExternalUrl(item.officialUrl)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:underline"
              >
                {getExternalActionLabel(item.type)} <ExternalLink size={12} />
              </button>
            ) : (
              <span className="text-[11px] text-[var(--color-text-muted)]">Official link unavailable</span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
