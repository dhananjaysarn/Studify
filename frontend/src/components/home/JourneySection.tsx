import { studentJourney, phaseColors } from "./homeData";

export default function JourneySection() {
  return (
  <section className="home-open-section mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="home-section-intro text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
        Long-Term Companion
      </p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text)] sm:text-4xl">
        From admission to your dream career.
      </h2>
      <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--color-text-secondary)]">
        Studify stays with you throughout each academic semester, transforming fragmented daily effort into validated career readiness.
      </p>
    </div>

    <div className="mt-12 grid gap-x-6 gap-y-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
      {studentJourney.map((stage, i) => (
        <div
          key={stage.label}
          className="home-feature-item flex flex-col items-start border-l border-white/30 pl-5 text-left"
        >
          <div>
            <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold ${phaseColors[i].badge}`}>
              {i + 1}
            </span>
            <h3 className="mt-4 text-base font-bold text-[var(--color-text)]">
              {stage.label}
            </h3>
            <p className="mt-2 text-xs leading-5 text-[var(--color-text-secondary)]">
              {stage.detail}
            </p>
          </div>

          <div className="mt-4">
            <span className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${phaseColors[i].label}`}>
              Phase {i + 1}
            </span>
          </div>
        </div>
      ))}
    </div>
  </section>
  );
}
