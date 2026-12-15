import { ArrowRight, ChevronRight, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { featureCards } from "./homeData";

export default function FeaturesSection() {
  return (
  <section id="features" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="home-section-intro mx-auto max-w-4xl px-6 py-8 text-center sm:px-10">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
        Complete Student OS
      </p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text)] sm:text-4xl">
        Everything a student needs to move forward.
      </h2>
      <p className="mx-auto mt-4 max-w-2xl text-base text-[var(--color-text-secondary)]">
        Studify connects coursework, intelligent tutoring, verified opportunities, and career planning into one coherent system.
      </p>
    </div>

    <div className="mt-12 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {featureCards.map((feat) => {
        const Icon = feat.icon;
        return (
          <div
            key={feat.title}
            className="home-feature-item group flex flex-col justify-between border-t border-white/30 py-7"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#ffc17c]/50 text-[#ffc17c]">
                  <Icon size={20} />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#f6e8d3]">
                  {feat.badge}
                </span>
              </div>
              <h3 className="mt-5 text-xl font-bold tracking-tight">
                {feat.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#f6e8d3]">
                {feat.description}
              </p>
            </div>

            <div className="mt-6">
              <Link
                to={feat.path}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffc17c] transition group-hover:gap-2.5"
              >
                Explore {feat.title}
                <ChevronRight size={14} />
              </Link>
            </div>
          </div>
        );
      })}

      {/* Quick Bonus Metric Card */}
      <div className="home-feature-item flex flex-col justify-between border-t border-white/30 py-7">
        <div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#ffc17c]/50 text-[#ffc17c]">
            <Zap size={20} />
          </span>
          <h3 className="mt-5 text-xl font-bold tracking-tight">
            Calm & Unified
          </h3>
          <p className="mt-2 text-sm leading-6 text-[#f6e8d3]">
            Say goodbye to fragmented bookmarks, missed deadlines, and disjointed study materials. Studify brings peace of mind to academic life.
          </p>
        </div>
        <div className="mt-6">
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffc17c] hover:underline"
          >
            Join Today <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  </section>
  );
}
