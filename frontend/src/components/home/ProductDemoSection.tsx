import { ArrowRight, BrainCircuit, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";

export default function ProductDemoSection() {
  return (
  <section className="home-open-section mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div className="grid gap-12 py-8 sm:py-12 lg:grid-cols-[1fr_1.2fr] lg:items-center">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">
          <BrainCircuit size={14} />
          Personalized AI Guidance
        </div>
        <h2 className="mt-4 text-3xl font-bold tracking-tight text-[var(--color-text)] sm:text-4xl">
          Meet your AI Academic & Career Mentor.
        </h2>
        <p className="mt-4 text-sm leading-6 text-[var(--color-text-secondary)]">
          Studify AI doesn't just regurgitate generic answers. It understands your exact university syllabus, pending deadlines, and career goals to produce actionable revision plans and tailored feedback.
        </p>

        <div className="mt-6 space-y-3">
          <div className="flex items-center gap-3 text-sm text-[var(--color-text-secondary)]">
            <CheckCircle2 size={18} className="text-[var(--color-success)] shrink-0" />
            <span>Custom multi-day exam revision schedules mapped to your dates</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-[var(--color-text-secondary)]">
            <CheckCircle2 size={18} className="text-[var(--color-success)] shrink-0" />
            <span>Interactive flashcards and quizzes for complex engineering concepts</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-[var(--color-text-secondary)]">
            <CheckCircle2 size={18} className="text-[var(--color-success)] shrink-0" />
            <span>Direct integration with your saved notes and productivity tasks</span>
          </div>
        </div>

        <div className="mt-8">
          <Link
            to="/learn/ai"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-[var(--color-surface)] shadow-sm transition hover:bg-[var(--color-primary-dark)]"
          >
            Meet your AI Brain
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {/* Interactive UI Preview Showcase */}
      <div className="home-ai-preview studify-card rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-6">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-red-400" />
            <div className="h-3 w-3 rounded-full bg-amber-400" />
            <div className="h-3 w-3 rounded-full bg-emerald-400" />
            <span className="ml-2 text-xs font-mono text-[var(--color-text-muted)]">
              studify-ai-session.ts
            </span>
          </div>
          <span className="rounded-md bg-[var(--color-primary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-primary)]">
            Operating Systems Lab
          </span>
        </div>

        {/* Conversation Flow */}
        <div className="mt-4 space-y-4 text-xs">
          {/* Student Message */}
          <div className="flex items-start justify-end gap-2.5">
            <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[var(--color-primary)] px-4 py-3 text-[var(--color-surface)] shadow-sm">
              <p className="font-medium">"Help me prepare for my OS mid-term exam in 5 days."</p>
            </div>
          </div>

          {/* AI Response */}
          <div className="flex items-start gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-xs font-bold text-[var(--color-surface)]">
              AI
            </span>
            <div className="max-w-[90%] space-y-3 rounded-2xl rounded-tl-sm border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm">
              <p className="font-semibold text-[var(--color-text)]">
                Based on your available schedule and course syllabus, here is your 5-Day Revision Strategy:
              </p>

              <div className="space-y-1.5 font-sans">
                <div className="rounded-lg bg-[var(--color-surface-soft)] p-2">
                  <span className="font-bold text-[var(--color-primary)]">Day 1:</span> Process Management, CPU Scheduling Algorithms (FCFS, SJF, Round Robin).
                </div>
                <div className="rounded-lg bg-[var(--color-surface-soft)] p-2">
                  <span className="font-bold text-[var(--color-primary)]">Day 2:</span> Process Synchronization & Inter-Process Communication (Semaphores & Mutex).
                </div>
                <div className="rounded-lg bg-[var(--color-surface-soft)] p-2">
                  <span className="font-bold text-[var(--color-primary)]">Day 3:</span> Deadlocks — Banker's Algorithm, Detection & Recovery conditions.
                </div>
                <div className="rounded-lg bg-[var(--color-surface-soft)] p-2">
                  <span className="font-bold text-[var(--color-primary)]">Day 4:</span> Memory Management — Paging, Segmentation & Virtual Memory algorithms.
                </div>
                <div className="rounded-lg bg-[var(--color-surface-soft)] p-2">
                  <span className="font-bold text-[var(--color-primary)]">Day 5:</span> Full Previous Year Question Paper Mock Exam & Flashcard revision.
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <span className="rounded-md border border-[var(--color-border)] px-2 py-1 text-[10px] text-[var(--color-text-secondary)]">
                  5 Quiz Questions Ready
                </span>
                <span className="rounded-md border border-[var(--color-border)] px-2 py-1 text-[10px] text-[var(--color-text-secondary)]">
                  Saved to Schedule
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
