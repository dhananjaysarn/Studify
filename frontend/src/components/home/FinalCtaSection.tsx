import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function FinalCtaSection() {
  return (
  <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-dark)] px-6 py-12 text-center text-[var(--color-surface)] shadow-xl sm:px-12 sm:py-16">
      <div className="relative z-10 mx-auto max-w-2xl">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Ready to take command of your student life?
        </h2>
        <p className="mt-4 text-sm text-[var(--color-surface-soft)] sm:text-base leading-6">
          Join thousands of students organizing their coursework, building verified skills, and stepping into careers with clarity.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
          <Link
            to="/register"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--color-surface)] px-7 py-3.5 text-sm font-bold text-[var(--color-primary)] shadow-md transition hover:bg-[var(--color-surface-soft)]"
          >
            Get Started Free
            <ArrowRight size={16} />
          </Link>
          <Link
            to="/about"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-surface)]/30 px-6 py-3.5 text-sm font-semibold text-[var(--color-surface)] transition hover:bg-[var(--color-surface)]/10"
          >
            Learn More About Us
          </Link>
        </div>
      </div>
    </div>
  </section>
  );
}
