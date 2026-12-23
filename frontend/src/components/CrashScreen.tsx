import { Component, type ReactNode } from "react";

/** A broken screen shows a way out instead of a blank page. */
export default class CrashScreen extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main role="alert" className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-sm opacity-70">Reload the page. If it happens again, tell us what you tapped.</p>
        <button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white">Reload</button>
        <a href="/contact" className="py-2 text-sm underline">Report the problem</a>
      </main>
    );
  }
}
