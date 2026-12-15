/** Static content of the landing page (feature cards, steps, student journey). */
import { BookOpen, BrainCircuit, Briefcase, Compass, TrendingUp } from "lucide-react";

export const featureCards = [
  {
    icon: BookOpen,
    tag: "Academic Core",
    title: "Learn",
    description:
      "Organize subjects, notes, syllabus progress, and assignments with contextual deadline tracking.",
    path: "/learn",
    tone: "emerald",
    badge: "Coursework Hub",
  },
  {
    icon: BrainCircuit,
    tag: "24/7 AI Companion",
    title: "AI Brain",
    description:
      "Get structured explanations, custom multi-day revision plans, flashcards, and instant academic guidance.",
    path: "/learn/ai",
    tone: "indigo",
    badge: "Intelligent Guidance",
  },
  {
    icon: TrendingUp,
    tag: "Skill Engineering",
    title: "Grow",
    description:
      "Measure skill gaps against target jobs, build progressive roadmaps, and maintain daily momentum.",
    path: "/grow",
    tone: "amber",
    badge: "Targeted Growth",
  },
  {
    icon: Compass,
    tag: "Vetted Matches",
    title: "Discover",
    description:
      "Find high-signal internships, scholarships, and hackathons ranked by verified eligibility scores.",
    path: "/discover",
    tone: "violet",
    badge: "Opportunity Engine",
  },
  {
    icon: Briefcase,
    tag: "Launchpad",
    title: "Career",
    description:
      "Prepare for mock interviews, generate tailored resumes, and track applications in a dedicated command center.",
    path: "/career",
    tone: "rose",
    badge: "First Role Ready",
  },
];

export const steps = [
  {
    step: "01",
    title: "Tell Studify about yourself",
    desc: "Input your college, semester, core subjects, current skill level, and intended target career role.",
  },
  {
    step: "02",
    title: "Build your personalized path",
    desc: "Studify analyzes your course syllabus and identifies specific skill gaps required for your dream position.",
  },
  {
    step: "03",
    title: "Learn and improve daily",
    desc: "Follow daily high-impact priority tasks, AI mentor revision plans, and structured module objectives.",
  },
  {
    step: "04",
    title: "Move toward your career",
    desc: "Apply to verified opportunity matches, practice real interview questions, and build undeniable proof of work.",
  },
];

export const studentJourney = [
  {
    label: "Admission",
    detail: "Set up semester subjects & baseline profile",
    status: "foundation",
  },
  {
    label: "Learn",
    detail: "Master coursework, lecture notes & assignments",
    status: "active",
  },
  {
    label: "Build Skills",
    detail: "Turn theoretical lessons into project proof",
    status: "active",
  },
  {
    label: "Discover",
    detail: "Unlock scholarships, hackathons & internships",
    status: "active",
  },
  {
    label: "Career",
    detail: "Ace interviews & step into your chosen industry",
    status: "destination",
  },
];
export const phaseColors = [
  { badge: "text-amber-300 border-amber-300/60", label: "text-amber-300" },
  { badge: "text-teal-300 border-teal-300/60", label: "text-teal-300" },
  { badge: "text-sky-300 border-sky-300/60", label: "text-sky-300" },
  { badge: "text-lime-300 border-lime-300/60", label: "text-lime-300" },
  { badge: "text-rose-300 border-rose-300/60", label: "text-rose-300" },
];
