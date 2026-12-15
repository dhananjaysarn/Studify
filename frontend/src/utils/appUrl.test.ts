import { afterEach, describe, expect, it, vi } from "vitest";
import { appUrl } from "./appUrl";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("appUrl keeps the GitHub Pages sub-path (OAuth, email and invite links)", () => {
  it("adds the base path on a project site", () => {
    vi.stubGlobal("window", { location: { origin: "https://user.github.io" } });
    vi.stubEnv("BASE_URL", "/studify/");
    expect(appUrl("/auth/callback")).toBe("https://user.github.io/studify/auth/callback");
    expect(appUrl("login")).toBe("https://user.github.io/studify/login");
  });
  it("works at the domain root", () => {
    vi.stubGlobal("window", { location: { origin: "https://studify.app" } });
    vi.stubEnv("BASE_URL", "/");
    expect(appUrl("/connect?join=abc")).toBe("https://studify.app/connect?join=abc");
  });
});
