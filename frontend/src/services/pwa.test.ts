import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const pub = (file: string) => resolve(__dirname, "../../public", file);
const manifest = JSON.parse(readFileSync(pub("manifest.webmanifest"), "utf8"));

describe("web app manifest", () => {
  it("has everything browsers need to offer Install", () => {
    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBe("Studify");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBeTruthy();
    expect(manifest.scope).toBe("./");
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("lists 192px, 512px and maskable icons and every icon file exists", () => {
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(manifest.icons.some((i: { purpose: string }) => i.purpose === "maskable")).toBe(true);
    for (const icon of manifest.icons) expect(existsSync(pub(icon.src)), icon.src).toBe(true);
    for (const shortcut of manifest.shortcuts) for (const icon of shortcut.icons) expect(existsSync(pub(icon.src))).toBe(true);
  });
});

describe("service worker and offline page", () => {
  const sw = readFileSync(pub("sw.js"), "utf8");
  it("keeps chat notifications and adds offline support", () => {
    expect(sw).toContain('addEventListener("push"');
    expect(sw).toContain('addEventListener("notificationclick"');
    expect(sw).toContain('addEventListener("fetch"');
    expect(sw).toContain("offline.html");
  });
  it("never caches API calls", () => {
    expect(sw).toContain('"/api/"');
  });
  it("has an offline page that exists and is self-contained", () => {
    const html = readFileSync(pub("offline.html"), "utf8");
    expect(html).toContain("You are offline");
    expect(html).not.toMatch(/<script\s+src=/i);
  });
});

describe("index.html links the app", () => {
  const html = readFileSync(resolve(__dirname, "../../index.html"), "utf8");
  it("declares the manifest, theme colour and iOS app tags", () => {
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).toContain('name="theme-color"');
    expect(html).toContain('name="apple-mobile-web-app-capable"');
    expect(html).toContain('rel="apple-touch-icon"');
  });
});
