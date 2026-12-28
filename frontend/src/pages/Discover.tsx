import OfficialSources from "../components/OfficialSources";
import DiscoverBrowse from "./discover/DiscoverBrowse";
import DiscoverDetails from "./discover/DiscoverDetails";
import DiscoverTracker from "./discover/DiscoverTracker";
import { useDiscoverPage } from "./discover/useDiscoverPage";

export default function Discover() {
  const pg = useDiscoverPage();
  const { opportunities, trackerView, setTrackerView } = pg;
  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">My opportunities</h1>
        <button onClick={() => setTrackerView(!trackerView)} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm font-medium">{trackerView ? "Browse" : "Application tracker"}</button>
      </section>
      {trackerView ? <DiscoverTracker pg={pg} /> : opportunities.length ? <DiscoverBrowse pg={pg} /> : (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center">
          <p className="text-sm font-semibold">No saved opportunities yet.</p>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">Open live jobs, internships and hackathons, then bookmark the ones you like.</p>
          <a href="/discover" className="mt-3 inline-block rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white">See live openings</a>
        </div>
      )}
      {!trackerView && <OfficialSources group="scholarships" />}
      <p className="text-xs text-[var(--color-text-secondary)]">Confirm dates and eligibility on the official website before applying.</p>

      <DiscoverDetails pg={pg} />
    </div>
  );
}
