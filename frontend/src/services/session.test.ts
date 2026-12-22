import { afterEach, describe, expect, it, vi } from "vitest";

function storage(initial: Record<string, string>) {
  const data = { ...initial };
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; }, removeItem: (k: string) => { delete data[k]; } };
}

async function callApi(supabaseEnabled: boolean, token: string | null) {
  vi.resetModules();
  const local = storage({ studify_token: "OLD", studify_refresh_token: "OLD-R" });
  const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubEnv("VITE_API_URL", "https://api.test/api/v1");
  vi.stubGlobal("localStorage", local);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("window", { setTimeout, clearTimeout, dispatchEvent: () => true });
  vi.doMock("./supabase", () => ({ supabaseEnabled, getAccessToken: async () => token }));
  const { api } = await import("./api");
  await api.get("/auth/me/");
  const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
  return { auth: (init.headers as Record<string, string>).Authorization, local };
}

describe("sign-in token source", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.doUnmock("./supabase"); });

  it("never falls back to an old local token when Supabase is configured", async () => {
    const { auth, local } = await callApi(true, null);
    expect(auth).toBeUndefined();
    expect(local.data).toEqual({});
  });
  it("uses the Supabase token", async () => {
    expect((await callApi(true, "SB")).auth).toBe("Bearer SB");
  });
  it("keeps the email/password login working without Supabase", async () => {
    expect((await callApi(false, null)).auth).toBe("Bearer OLD");
  });
});

describe("push on logout", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it("removes the browser subscription", async () => {
    vi.resetModules();
    const unsubscribe = vi.fn(async () => true);
    vi.stubGlobal("window", { PushManager: 1, Notification: 1 });
    vi.stubGlobal("Notification", {});
    vi.stubGlobal("navigator", { serviceWorker: { getRegistration: async () => ({ pushManager: { getSubscription: async () => ({ unsubscribe }) } }) } });
    const { dropPushSubscription } = await import("./push");
    await dropPushSubscription();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });
});
