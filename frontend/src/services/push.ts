import { api } from "./api";

export type PushState = "unsupported" | "unavailable" | "off" | "on" | "blocked";

const supported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const toKey = (b64: string) => {
  const raw = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

/** False when the browser's subscription was made with a different server key: pushes to it would be refused. */
export function sameKey(sub: { options?: { applicationServerKey?: ArrayBuffer | null } }, key: string): boolean {
  const used = sub.options?.applicationServerKey;
  if (!used) return true; // the browser does not say
  const a = new Uint8Array(used), b = toKey(key);
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

/** Stop alerts in this browser. Needs no sign-in token; the server forgets the address on its next send (404/410). */
export async function dropPushSubscription(): Promise<void> {
  if (!supported()) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration(`${import.meta.env.BASE_URL}`);
    await (await reg?.pushManager.getSubscription())?.unsubscribe();
  } catch { /* nothing to remove */ }
}

/** Is closed-tab alerting possible here, and is this browser already signed up? */
export async function pushState(): Promise<PushState> {
  if (!supported()) return "unsupported";
  try {
    const k = await api.get<{ enabled: boolean; key: string }>("/connect/push/key/");
    if (!k?.enabled) return "unavailable";
    if (Notification.permission === "denied") return "blocked";
    const reg = await navigator.serviceWorker.getRegistration(`${import.meta.env.BASE_URL}`);
    const sub = await reg?.pushManager.getSubscription();
    if (!sub || Notification.permission !== "granted" || !sameKey(sub, k.key)) return "off";
    // Tell the server again: it may have dropped or never stored this browser (restore, expiry, failed first save).
    await api.post("/connect/push/subscription/", sub.toJSON()).catch(() => undefined);
    return "on";
  } catch { return "unavailable"; }
}

export async function enablePush(): Promise<PushState> {
  const k = await api.get<{ enabled: boolean; key: string }>("/connect/push/key/");
  if (!k?.enabled) return "unavailable";
  if ((await Notification.requestPermission()) !== "granted") return "blocked";
  await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
  const reg = await navigator.serviceWorker.ready;
  let existing = await reg.pushManager.getSubscription();
  if (existing && !sameKey(existing, k.key)) { await existing.unsubscribe(); existing = null; }
  const sub = existing ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(k.key) }));
  await api.post("/connect/push/subscription/", sub.toJSON());
  return "on";
}

export async function disablePush(): Promise<PushState> {
  const reg = await navigator.serviceWorker.getRegistration(`${import.meta.env.BASE_URL}`);
  const sub = await reg?.pushManager.getSubscription();
  if (sub) { await api.delete(`/connect/push/subscription/?endpoint=${encodeURIComponent(sub.endpoint)}`).catch(() => undefined); await sub.unsubscribe(); }
  return "off";
}
