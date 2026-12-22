import OfficialSources from "../components/OfficialSources";
import PageAICard from "../components/PageAICard";
import LiveFeed from "../components/LiveFeed";
import { Sparkles } from "lucide-react";
import { HeroCarousel } from "../components/ui/hero-carousel";
import DiscoverBrowse from "./discover/DiscoverBrowse";
import DiscoverDetails from "./discover/DiscoverDetails";
import DiscoverTracker from "./discover/DiscoverTracker";
import { useDiscoverPage } from "./discover/useDiscoverPage";

export default function Discover() {
  const pg = useDiscoverPage();
  const { opportunities, student, career, liveFeeds, trackerView, setTrackerView, featuredCarouselItems } = pg;
  return (
    <div className="space-y-8">
      <LiveFeed feeds={liveFeeds} />
      <OfficialSources group="scholarships" />
      <PageAICard
        title="AI Opportunity Guide"
        items={[
          { label: "Best matches for me", q: "Based on my course, skills and target role, which types of opportunities should I apply to first?", format: "flash_notes" },
          { label: "Prepare for a hackathon", q: "How do I prepare for my first hackathon? Give a checklist.", format: "steps" },
          { label: "Scholarship tips", q: "How do I write a strong scholarship application? Give a short guide.", format: "flash_notes" },
          { label: "Internship cold email", q: "Write a short internship application email for my target role using my profile.", format: "short" },
          { label: "Quiz: application readiness", q: "Quiz me on how to apply for internships.", format: "quiz" },
        ]}
      />
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[var(--color-primary)]" data-letters>
            Discover
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[var(--color-text)] sm:text-4xl">Opportunities that fit your journey</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--color-text-secondary)]">
            Explore scholarships, hackathons, competitions, courses, internships, jobs, and certifications matched to your profile as a {student.level} student targeting {career.role}.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTrackerView(!trackerView)}
            className={`text-xs font-medium transition ${trackerView ? "text-[var(--color-primary)]" : "text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"}`}
          >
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
          <HeroCarousel items={featuredCarouselItems} brand="STUDIFY" />
        </div>
      </section>

      <div className="p-4 border-b border-[var(--color-border-soft)]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-6 w-6 items-center justify-center text-white">
              <Sparkles size={16} />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--color-primary)]">Personalized for Target Role: {career.role}</p>
              <p className="text-xs text-[var(--color-primary)]">Prioritizing React & Python internships, full-stack courses, and SIH hackathons.</p>
            </div>
          </div>
          <span className="text-xs font-medium text-[var(--color-text-secondary)]">{opportunities.length} total opportunities in database</span>
        </div>
      </div>

      {!trackerView ? <DiscoverBrowse pg={pg} /> : <DiscoverTracker pg={pg} />}

      <div className="p-4 border-t border-[var(--color-border-soft)] mt-8">
        <p className="text-xs leading-5 text-amber-800">
          <strong>Official Verification Advisory:</strong> Studify provides intelligent match estimates based on your student profile and academic criteria. We do not process direct applications or issue binding
          eligibility guarantees. Always verify formal dates, prerequisites, and institutional guidelines on the official provider website before applying.
        </p>
      </div>

      <DiscoverDetails pg={pg} />
    </div>
  );
}
