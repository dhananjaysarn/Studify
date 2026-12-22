import { useEffect } from "react";
import { Link } from "react-router-dom";

export default function NotFound() {
  useEffect(() => {
    document.title = "Page not found — Studify";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  return (
    <main id="main-content" className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center text-[var(--color-text)]">
      <p className="text-sm font-semibold uppercase tracking-widest text-[var(--color-primary)]">404</p>
      <h1 className="text-3xl font-extrabold sm:text-4xl">Page not found</h1>
      <p className="max-w-md text-[var(--color-text-secondary)]">The page you are looking for does not exist or has moved.</p>
      <Link to="/" className="rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-[var(--color-surface)]">
        Back to home
      </Link>
    </main>
  );
}
