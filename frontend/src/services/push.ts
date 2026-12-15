import { api } from "./api";

export type PushState = "unsupported" | "unavailable" | "off" | "on" | "blocked";

const supported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const toKey = (b64: string) => {
  const raw = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

/** Is closed-tab alerting possible here, and is this browser already signed up? */
export async function pushState(): Promise<PushState> {
  if (!supported()) return "unsupported";
  try {
    const k = await api.get<{ enabled: boolean }>("/connect/push/key/");
    if (!k?.enabled) return "unavailable";
    if (Notification.permission === "denied") return "blocked";
    const reg = await navigator.serviceWorker.getRegistration(`${import.meta.env.BASE_URL}`);
    return (await reg?.pushManager.getSubscription()) && Notification.permission === "granted" ? "on" : "off";
  } catch { return "unavailable"; }
}

export async function enablePush(): Promise<PushState> {
  const k = await api.get<{ enabled: boolean; key: string }>("/connect/push/key/");
  if (!k?.enabled) return "unavailable";
  if ((await Notification.requestPermission()) !== "granted") return "blocked";
  await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(k.key) }));
  await api.post("/connect/push/subscription/", sub.toJSON());
  return "on";
}

export async function disablePush(): Promise<PushState> {
  const reg = await navigator.serviceWorker.getRegistration(`${import.meta.env.BASE_URL}`);
  const sub = await reg?.pushManager.getSubscription();
  if (sub) { await api.delete(`/connect/push/subscription/?endpoint=${encodeURIComponent(sub.endpoint)}`).catch(() => undefined); await sub.unsubscribe(); }
  return "off";
}
