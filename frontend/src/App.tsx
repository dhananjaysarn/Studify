import { Accessibility, Cookies, Copyright, DataDeletion, Faq, Grievance, Guide, Help, Legal, Privacy, SiteMap, Terms } from "./pages/Info";
import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";

import ModuleLayout from "./layout/ModuleLayout";
import PublicLayout from "./layout/PublicLayout";
import { GuestRoute, ProtectedRoute } from "./components/AuthGuard";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const DashboardHome = lazy(() => import("./pages/DashboardHome"));
const Learn = lazy(() => import("./pages/Learn"));
const Grow = lazy(() => import("./pages/Grow"));
const Career = lazy(() => import("./pages/Career"));
import BackendStatusBanner from "./components/BackendStatusBanner";
import SkipLink from "./components/SkipLink";
const Profile = lazy(() => import("./pages/Profile"));

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const AIMentor = lazy(() => import("./pages/AIMentor"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Build = lazy(() => import("./pages/Build"));
const Connect = lazy(() => import("./pages/Connect"));
const DiscoverHub = lazy(() => import("./pages/DiscoverHub"));
const Home = lazy(() => import("./pages/Home"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Reviews = lazy(() => import("./pages/Reviews"));
const NotFound = lazy(() => import("./pages/NotFound"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function DocumentTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    const titles: Record<string, string> = {
      "/": "Studify — Your Personal AI Student Operating System",
      "/about": "About Studify — Built for students who want direction",
      "/reviews": "Studify Reviews & Ratings",
      "/contact": "Contact Studify",
      "/login": "Log in to Studify",
      "/register": "Create your Studify account",
      "/dashboard": "Studify Dashboard",
      "/dashboard/overview": "Studify Dashboard Overview",
      "/learn": "Learn — Studify",
      "/ai-brain": "AI Brain — Studify",
      "/build": "Build — Studify",
      "/connect": "Connect — Studify",
      "/grow": "Grow — Studify",
      "/career": "Career — Studify",
      "/profile": "Profile — Studify",
    };
    document.title = titles[pathname] ?? "Studify";

    // Per-page canonical + og:url (absolute, no trailing slash except home)
    const base = "https://studify-bice-pi.vercel.app".replace(/\/$/, "");
    const url = base + (pathname === "/" ? "/" : pathname.replace(/\/$/, ""));
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", url);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", url);
  }, [pathname]);

  return null;
}

function ClickSounds() {
  useEffect(() => {
    const interactiveSelector = [
      "a[href]",
      "button",
      "input",
      "select",
      "textarea",
      "summary",
      "[role='link']",
      "[role='button']",
      "[role='checkbox']",
      "[role='menuitem']",
      "[role='option']",
      "[role='radio']",
      "[role='switch']",
      "[role='tab']",
    ].join(", ");
    let audioContext: AudioContext | null = null;

    const playTick = () => {
      if (!audioContext || audioContext.state !== "running") return;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      const startTime = audioContext.currentTime;

      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(1100, startTime);
      oscillator.frequency.exponentialRampToValueAtTime(720, startTime + 0.035);
      volume.gain.setValueAtTime(0.0001, startTime);
      volume.gain.exponentialRampToValueAtTime(0.07, startTime + 0.004);
      volume.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.07);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(startTime);
      oscillator.stop(startTime + 0.075);
    };

    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const target = event.target;
      const control = target.closest<HTMLElement>(interactiveSelector)
        ?? (target.closest("label") as HTMLLabelElement | null)?.control;
      if (!control || control.matches(":disabled, [aria-disabled='true']")) return;
      if (typeof window.AudioContext === "undefined") return;

      audioContext ??= new AudioContext();
      if (audioContext.state === "running") {
        playTick();
      } else {
        void audioContext.resume().then(
          playTick,
          (error: unknown) => console.error("Unable to start click audio.", error),
        );
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      if (audioContext) void audioContext.close();
    };
  }, []);

  return null;
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <div className="relative min-h-screen bg-[var(--color-background)]">
        <DocumentTitle />
        <SkipLink />
        <BackendStatusBanner />
        <ScrollToTop />
        <ClickSounds />
        <div className="relative z-10">
          <Suspense fallback={<div role="status" className="flex min-h-[40vh] items-center justify-center text-sm opacity-70">Loading…</div>}>
          <Routes>
            {/* =========================
                PUBLIC WEBSITE ARCHITECTURE
            ========================= */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/reviews" element={<Reviews />} />
            </Route>

            {/* =========================
                AUTHENTICATION (GUEST ONLY)
            ========================= */}
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />

            <Route
              path="/register"
              element={
                <GuestRoute>
                  <Register />
                </GuestRoute>
              }
            />

            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/auth/reset" element={<ResetPassword />} />

            {/* =========================
                STUDENT OS (PROTECTED)
            ========================= */}
            <Route element={<PublicLayout />}>
              <Route path="/guide" element={<Guide />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/faq" element={<Faq />} />
              <Route path="/legal" element={<Legal />} />
              <Route path="/help" element={<Help />} />
              <Route path="/cookies" element={<Cookies />} />
              <Route path="/copyright" element={<Copyright />} />
              <Route path="/accessibility" element={<Accessibility />} />
              <Route path="/data-deletion" element={<DataDeletion />} />
              <Route path="/grievance" element={<Grievance />} />
              <Route path="/sitemap" element={<SiteMap />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardHome />} />
              <Route element={<ModuleLayout />}>
                <Route path="/dashboard/overview" element={<Dashboard />} />
                <Route path="/learn" element={<Learn />} />
                <Route path="/ai-brain" element={<AIMentor />} />
                <Route path="/learn/ai" element={<Navigate to="/ai-brain" replace />} />
                <Route path="/ai-mentor" element={<Navigate to="/ai-brain" replace />} />
                <Route path="/build" element={<Build />} />
                <Route path="/connect" element={<Connect />} />
                <Route path="/grow" element={<Grow />} />
                <Route path="/discover" element={<DiscoverHub />} />
                <Route path="/career" element={<Career />} />
                <Route path="/profile" element={<Profile />} />
              </Route>
            </Route>

            {/* =========================
                FALLBACK ROUTE
            ========================= */}
            <Route
              path="*"
              element={<NotFound />}
            />
          </Routes>
          </Suspense>
        </div>
      </div>
    </BrowserRouter>
  );
}
