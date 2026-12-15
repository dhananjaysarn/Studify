import type { ReactNode } from "react";
import StudentScene from "./StudentScene";

/** Calm, glassy auth layout: scene behind, short encouraging copy beside the form (stacked on phones). */
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <StudentScene />
      <div className="grid w-full max-w-5xl items-center gap-10 lg:grid-cols-2">
        <div className="hidden rounded-3xl border border-white/30 bg-[var(--color-surface)]/70 p-8 shadow-lg backdrop-blur-md lg:block">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-[var(--color-primary)]">Studify</p>
          <h2 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-[var(--color-text)]">Your learning.<br />Your growth.<br />Your future.</h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--color-text-secondary)]">A quiet place to study, build skills, find opportunities and keep track of everything that matters. Take it one step at a time.</p>
        </div>
        <div className="mx-auto w-full max-w-md">
          <div className="rounded-3xl border border-white/40 bg-[var(--color-surface)]/80 p-6 shadow-xl backdrop-blur-md sm:p-8">
            <div className="mb-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-lg font-bold text-white shadow">S</div>
              <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--color-text)]">{title}</h1>
              <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{subtitle}</p>
            </div>
            {children}
            <p className="mt-5 text-center text-[11px] text-[var(--color-text-muted)]">Free for students. We never sell your data.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
