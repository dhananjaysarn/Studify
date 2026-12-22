// Installable web app (PWA): registers the service worker once and remembers the browser's "install" offer so the
// Install button can use it at any time, even if the browser made the offer before the page finished loading.

type InstallChoice = { outcome: "accepted" | "dismissed"; platform: string };
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<InstallChoice> };

export type InstallInfo = { installed: boolean; canPrompt: boolean; ios: boolean };

const hasWindow = typeof window !== "undefined";
let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
let started = false;
const listeners = new Set<() => void>();

export function isStandalone(): boolean {
  if (!hasWindow) return false;
  const media = (query: string) => (typeof window.matchMedia === "function" ? window.matchMedia(query).matches : false);
  return media("(display-mode: standalone)") || media("(display-mode: window-controls-overlay)") || media("(display-mode: fullscreen)")
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function isIos(): boolean {
  if (!hasWindow) return false;
  const ua = navigator.userAgent || "";
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); // iPadOS reports as a Mac
}

const compute = (): InstallInfo => ({ installed, canPrompt: deferred !== null, ios: isIos() });
let info: InstallInfo = compute();

function emit() {
  info = compute();
  listeners.forEach((listener) => listener());
}

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const getInstallInfo = (): InstallInfo => info;

/** Opens the browser's own install window. Returns "unavailable" when the browser has no install offer to show. */
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  const offer = deferred;
  if (!offer) return "unavailable";
  deferred = null; // an offer can only be used once
  emit();
  await offer.prompt();
  const choice = await offer.userChoice;
  if (choice.outcome === "accepted") installed = true;
  emit();
  return choice.outcome;
}

/** Call once at start-up (before React renders so an early install offer is not missed). */
export function initPwa(): void {
  if (!hasWindow || started) return;
  started = true;
  installed = isStandalone();
  emit();

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // keep the offer for our own button instead of the browser's mini bar
    deferred = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => { deferred = null; installed = true; emit(); });
  if (typeof window.matchMedia === "function") {
    window.matchMedia("(display-mode: standalone)").addEventListener?.("change", () => { installed = isStandalone(); emit(); });
  }

  // Only in the built site: during `npm run dev` a cache would hide your latest code changes.
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    const base = import.meta.env.BASE_URL;
    window.addEventListener("load", () => { navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => undefined); });
  }
}
