import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import HeroPreview from "./HeroPreview";
import { WordsPullUp } from "../ui/words-pull-up";

export default function HeroSection() {
  const { isAuthenticated } = useAppContext();
  return (
  <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="home-hero relative overflow-hidden rounded-[32px] border border-[var(--color-border)] bg-[rgba(92,53,29,0.28)] px-6 py-12 shadow-[var(--shadow-card)] sm:px-10 lg:px-16 lg:py-18">
      <div className="relative z-10 grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        {/* Left Hero Content */}
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-primary)]">
            <Sparkles size={14} />
            <span>Your Personal AI Student Operating System</span>
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-[-0.04em] text-[var(--color-text)] sm:text-5xl lg:text-6xl/tight">
            <WordsPullUp text="Study smarter." />{" "}
            <br />
            <span className="text-[var(--color-primary)]">
              <WordsPullUp text="Own your student journey." delay={0.4} />
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-[var(--color-text-secondary)] sm:text-lg">
            Learn smarter. Build real skills. Discover opportunities. Prepare for your career — all organized inside one calm, distraction-free student workspace.
          </p>

          {/* CTAs */}
          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <Link
              to={isAuthenticated ? "/dashboard" : "/register"}
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[var(--color-primary)] px-6 py-3.5 text-sm font-semibold text-[var(--color-surface)] shadow-md transition hover:bg-[var(--color-primary-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            >
              {isAuthenticated ? "Go to Workspace" : "Get started with us"}
              <ArrowRight size={16} />
            </Link>

            <a
              href="#features"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-3.5 text-sm font-semibold text-[var(--color-text)] shadow-sm transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            >
              Explore Studify
            </a>
          </div>

          {/* Micro Metrics Pill Group */}
          <div className="mt-10 flex flex-wrap gap-2.5">
            <div className="stat-pill inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
              <span className="font-bold text-[var(--color-text)]">Study</span>
              <span>Notes and exam papers</span>
            </div>
            <div className="stat-pill inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
              <span className="font-bold text-[var(--color-text)]">Career</span>
              <span>Jobs and internships</span>
            </div>
            <div className="stat-pill inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
              <span className="font-bold text-[var(--color-text)]">AI</span>
              <span>Study help</span>
            </div>
          </div>
        </div>

        {/* Right Hero Preview Visualization (Interactive Real UI Preview) */}
        <div className="relative">
          <HeroPreview />
        </div>
      </div>
    </div>
  </section>
  );
}
