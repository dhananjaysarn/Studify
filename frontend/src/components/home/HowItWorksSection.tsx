import { steps } from "./homeData";

export default function HowItWorksSection() {
  return (
  <section className="home-open-section mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="py-8 sm:py-12 lg:py-16">
      <div className="max-w-xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
          Workflow
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text)] sm:text-4xl">
          How Studify works for you.
        </h2>
        <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
          A structured 4-step loop designed to guide students from day one to career graduation.
        </p>
      </div>

      <div className="mt-12 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((item) => (
          <div
            key={item.step}
            className="home-feature-item border-l border-white/30 py-2 pl-5"
          >
            <span className="text-xs font-bold tracking-[0.18em] text-[var(--color-primary)]">
              {item.step}
            </span>
            <h3 className="mt-2 text-base font-bold leading-snug text-[var(--color-text)]">
              {item.title}
            </h3>
            <p className="mt-2 text-xs leading-5 text-[var(--color-text-secondary)]">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  </section>
  );
}
