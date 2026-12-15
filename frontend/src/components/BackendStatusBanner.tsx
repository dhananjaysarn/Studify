import { useCallback, useEffect, useState } from "react";

type State = "checking" | "ok" | "unset" | "down";

/** Tells the user (instead of silently failing) when the API is not configured or not reachable. */
export default function BackendStatusBanner() {
  const baseUrl = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "");
  const [state, setState] = useState<State>(baseUrl ? "checking" : "unset");
  const [slow, setSlow] = useState(false);

  const check = useCallback(async () => {
    if (!baseUrl) { setState("unset"); return; }
    setState("checking");
    const slowTimer = window.setTimeout(() => setSlow(true), 4000);
    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 60000);
    try {
      const res = await fetch(`${baseUrl}/health/`, { signal: controller.signal });
      setState(res.ok ? "ok" : "down");
    } catch {
      setState("down");
    } finally {
      window.clearTimeout(slowTimer);
      window.clearTimeout(abortTimer);
      setSlow(false);
    }
  }, [baseUrl]);

  useEffect(() => { void check(); }, [check]);

  if (state === "ok" || (state === "checking" && !slow)) return null;

  const text =
    state === "unset" ? "The website is not connected to the server yet (VITE_API_URL is not set), so saving and loading will fail."
    : state === "checking" ? "Waking up the server. The free plan can take up to a minute. Please wait..."
    : "Cannot reach the server. It may be starting up, or the website address is not allowed by the server (CORS).";

  return (
    <div role="status" className={`fixed inset-x-0 top-0 z-[100] flex flex-wrap items-center justify-center gap-3 px-4 py-2 text-sm text-white ${state === "checking" ? "bg-amber-600" : "bg-red-600"}`}>
      <span>{text}</span>
      {state !== "unset" && state !== "checking" && (
        <button type="button" onClick={() => void check()} className="rounded border border-white/70 px-2 py-0.5 font-medium">Retry</button>
      )}
    </div>
  );
}
