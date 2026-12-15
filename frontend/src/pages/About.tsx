import {
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  Compass,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  Lock,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

export default function About() {
  const principles = [
    {
      icon: Users,
      title: "Student-First",
      description:
        "Every feature is designed around reducing academic anxiety, increasing focus, and empowering independent mastery.",
    },
    {
      icon: Lock,
      title: "Privacy-Conscious",
      description:
        "Your notes, course records, and mock attempts belong to you. We practice transparent data ethics and zero selling of student data.",
    },
    {
      icon: Lightbulb,
      title: "Practical & Actionable",
      description:
        "We reject busywork and vanity metrics. Studify highlights what actually moves you forward today.",
    },
    {
      icon: HeartHandshake,
      title: "Accessible to All",
      description:
        "Designed to be responsive, lightweight, keyboard accessible, and readable across all devices and connections.",
    },
    {
      icon: BrainCircuit,
      title: "Evidence-Driven",
      description:
        "We prioritize proven study techniques—spaced repetition, practice active recall, and structured question analysis.",
    },
    {
      icon: Target,
      title: "Career-Oriented",
      description:
        "Academic knowledge shouldn't remain isolated in a vacuum; we connect every course milestone directly to industry opportunities.",
    },
  ];

  const ecosystem = [
    {
      name: "Learn",
      tagline: "Coursework & Material Intelligence",
      description:
        "Organize syllabus subjects, digital notes, past question papers, and assignments in one accessible repository.",
      path: "/learn",
    },
    {
      name: "AI Brain",
      tagline: "Your 24/7 Academic & Career Tutor",
      description:
        "Get instant concept breakdowns, multi-day exam prep calendars, practice flashcards, and prompt guidance.",
      path: "/learn/ai",
    },
    {
      name: "Grow",
      tagline: "Skill Readiness & Daily Productivity",
      description:
        "Track technical competencies against market expectations, build semester goals, and complete focused pomodoro sessions.",
      path: "/grow",
    },
    {
      name: "Discover",
      tagline: "Verified Student Opportunities",
      description:
        "Explore curated internships, scholarships, hackathons, and certifications with personalized qualification matching.",
      path: "/discover",
    },
    {
      name: "Career",
      tagline: "The Student Career Launchpad",
      description:
        "Interactive mock interview evaluations, automated ATS-friendly resume builders, and application status pipelines.",
      path: "/career",
    },
  ];

  return (
    <div className="space-y-24 py-8 md:py-12">
      {/* 1. Hero Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        <div className="mx-auto max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-primary)] shadow-sm">
            <Sparkles size={14} />
            Why Studify Exists
          </div>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[var(--color-text)] sm:text-5xl lg:text-6xl">
            Built for students who want direction, <br />
            <span className="text-[var(--color-primary)]">not just information.</span>
          </h1>
          <p className="mt-6 text-base leading-7 text-[var(--color-text-secondary)] sm:text-lg">
            College is full of resources, portals, and materials—yet students remain uncertain about what to prioritize next. Studify is the student operating system that turns chaos into clarity.
          </p>
        </div>
      </section>

      {/* 2. Problem & Solution Comparison */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2">
          {/* The Problem Card */}
          <div className="studify-card rounded-3xl border border-red-200/60 bg-red-50/30 p-8 dark:border-red-950/40 dark:bg-red-950/10">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
              The Reality Today
            </span>
            <h2 className="mt-2 text-2xl font-bold text-[var(--color-text)]">
              The Scattered Student Dilemma
            </h2>
            <ul className="mt-6 space-y-3.5 text-sm text-[var(--color-text-secondary)]">
              <li className="flex items-start gap-2.5">
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-100 text-[10px] font-bold text-red-600">✕</span>
                <span>Class notes scattered across notebook photos, messaging apps, and drive links.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-100 text-[10px] font-bold text-red-600">✕</span>
                <span>Uncertainty about how classroom theory translates to real-world job requirements.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-100 text-[10px] font-bold text-red-600">✕</span>
                <span>Missed scholarship deadlines and obscure internship applications lost in inbox spam.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-100 text-[10px] font-bold text-red-600">✕</span>
                <span>Lack of a structured daily priority: "What should I actually be studying right now?"</span>
              </li>
            </ul>
          </div>

          {/* The Solution Card */}
          <div className="studify-card rounded-3xl border border-emerald-200/60 bg-emerald-50/30 p-8 dark:border-emerald-950/40 dark:bg-emerald-950/10">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              The Studify Answer
            </span>
            <h2 className="mt-2 text-2xl font-bold text-[var(--color-text)]">
              A Unified Operating System
            </h2>
            <ul className="mt-6 space-y-3.5 text-sm text-[var(--color-text-secondary)]">
              <li className="flex items-start gap-2.5">
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-600">✓</span>
                <span>One calm, consolidated workspace for syllabus, notes, attendance, and assignments.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-600">✓</span>
                <span>An AI mentor that reads your specific curriculum and creates customized revision plans.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-600">✓</span>
                <span>A direct bridge connecting your subjects to target tech skills and verified internship matches.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-600">✓</span>
                <span>Clear, actionable "What should I do next?" dashboard guidance every single day.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 3. Mission & Vision */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 sm:p-12 lg:p-16 shadow-sm">
          <div className="grid gap-10 md:grid-cols-2">
            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
                Our Mission
              </span>
              <h2 className="text-2xl font-bold text-[var(--color-text)]">
                Empower every student with purpose and clarity.
              </h2>
              <p className="text-sm leading-6 text-[var(--color-text-secondary)]">
                Our mission is to ensure that no student feels lost in the modern educational landscape. We want every student to understand what to learn, why it matters, and exactly what to do next.
              </p>
            </div>

            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
                Our Vision
              </span>
              <h2 className="text-2xl font-bold text-[var(--color-text)]">
                A world of proactive, fulfilled learners.
              </h2>
              <p className="text-sm leading-6 text-[var(--color-text-secondary)]">
                A world where every student—regardless of institution or background—has access to an intelligent, private, and personal academic companion that supports them from admission day to professional employment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Core Principles */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
            Values
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text)] sm:text-4xl">
            Our Core Principles
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--color-text-secondary)]">
            The foundational standards that shape every interaction, interface, and algorithm in Studify.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {principles.map((pr) => {
            const Icon = pr.icon;
            return (
              <div
                key={pr.title}
                className="studify-card rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                  <Icon size={20} />
                </div>
                <h3 className="mt-4 text-lg font-bold text-[var(--color-text)]">
                  {pr.title}
                </h3>
                <p className="mt-2 text-xs leading-5 text-[var(--color-text-secondary)]">
                  {pr.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Product Ecosystem Walkthrough */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 sm:p-12">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
              Architecture
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-text)]">
              The 5 Modules of Studify
            </h2>
            <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
              Each module handles a vital phase of your academic lifecycle, completely synchronized with one another.
            </p>
          </div>

          <div className="mt-10 space-y-4">
            {ecosystem.map((mod) => (
              <div
                key={mod.name}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-soft)] p-5 transition hover:border-[var(--color-primary)] sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-bold text-[var(--color-text)]">{mod.name}</h3>
                    <span className="text-xs font-semibold text-[var(--color-primary)]">
                      {mod.tagline}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    {mod.description}
                  </p>
                </div>
                <Link
                  to={mod.path}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                >
                  View Module <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Call to Action */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[var(--color-surface)] border border-[var(--color-border)] p-8 text-center sm:p-12">
          <h2 className="text-2xl font-bold text-[var(--color-text)] sm:text-3xl">
            Start your Studify journey today
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--color-text-secondary)]">
            Experience what a calm, well-structured semester feels like. Free for students.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-[var(--color-surface)] shadow-md transition hover:bg-[var(--color-primary-dark)]"
            >
              Get Started Now <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
