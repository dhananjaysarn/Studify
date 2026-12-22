import { ArrowRight, BookCheck, BrainCircuit, Sparkles, Target } from "lucide-react";
import { Link } from "react-router-dom";
import { WordsPullUp } from "../ui/words-pull-up";

export default function HeroSection() {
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
              to="/register"
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[var(--color-primary)] px-6 py-3.5 text-sm font-semibold text-[var(--color-surface)] shadow-md transition hover:bg-[var(--color-primary-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            >
              Get Started Free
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
              <span className="font-bold text-[var(--color-text)]">92%</span>
              <span>Average Focus Score</span>
            </div>
            <div className="stat-pill inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
              <span className="font-bold text-[var(--color-text)]">100%</span>
              <span>Verified Opportunities</span>
            </div>
            <div className="stat-pill inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
              <span className="font-bold text-[var(--color-text)]">24/7</span>
              <span>AI Academic Mentorship</span>
            </div>
          </div>
        </div>

        {/* Right Hero Preview Visualization (Interactive Real UI Preview) */}
        <div className="relative">
          <div className="studify-card relative rounded-[28px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--color-border-soft)] pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
                  Student Workspace
                </span>
                <h2 className="text-base font-bold text-[var(--color-text)]">
                  Today's Priorities
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-success-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-success)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)] animate-pulse" />
                Semester 5 On Track
              </span>
            </div>

            {/* Main Card Item */}
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-4.5 transition hover:border-[var(--color-primary)]">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                      Next Exam Focus
                    </span>
                    <p className="text-sm font-bold text-[var(--color-text)]">
                      Database Systems & SQL Normalization
                    </p>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      Mid-term Revision · Chapter 5 Notes Attached
                    </p>
                  </div>
                  <span className="rounded-lg bg-[var(--color-primary-soft)] p-2 text-[var(--color-primary)]">
                    <BookCheck size={18} />
                  </span>
                </div>
                <div className="mt-3.5">
                  <div className="flex justify-between text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
                    <span>Preparation Mastery</span>
                    <span className="font-semibold text-[var(--color-text)]">84%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                    <div className="h-full w-[84%] rounded-full bg-[var(--color-primary)]" />
                  </div>
                </div>
              </div>

              {/* Two Subcards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-3.5">
                  <div className="flex items-center justify-between text-indigo-500">
                    <BrainCircuit size={17} />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-success)]">
                      Active
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[var(--color-text)]">
                    AI Brain Study Plan
                  </p>
                  <p className="text-[11px] text-[var(--color-text-secondary)]">
                    Day 2: Deadlocks & BCNF
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-3.5">
                  <div className="flex items-center justify-between text-[var(--color-primary)]">
                    <Target size={17} />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                      Match
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[var(--color-text)]">
                    Target: Full-Stack Dev
                  </p>
                  <p className="text-[11px] text-[var(--color-text-secondary)]">
                    Skill Gap: Docker (32%)
                  </p>
                </div>
              </div>

              {/* Micro Quick Action Preview */}
              <div className="flex items-center justify-between rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs">
                <span className="text-[var(--color-text-secondary)]">
                  Upcoming: OS Lab Submission
                </span>
                <span className="font-medium text-[var(--color-primary)]">
                  Due Tomorrow
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
  );
}
