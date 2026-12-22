import { beforeEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
vi.mock("./api", () => ({ api: { isConfigured: true, get: (...a: unknown[]) => get(...a) } }));

import { backendFeed } from "./liveFeeds";

const card = (o = {}) => ({ id: "x:1", title: "React Intern", org: "Co", location: "Remote", url: "https://x.org/1", source: "Remotive", posted: "2026-12-18", summary: "s", tags: ["react"], stat: "", badge: "", match: 80, matched: ["react"], fresh: "new", ...o });

describe("backendFeed", () => {
  beforeEach(() => get.mockReset());

  it("sends kind, query and the student's skills, and maps cards", async () => {
    get.mockResolvedValue({ results: [card()] });
    const items = await backendFeed("internships", ["react", "css"], "frontend")({ q: "", topic: "intern" });
    const url = String(get.mock.calls[0][0]);
    expect(url).toContain("kind=internships"); expect(url).toContain("skills=react%2Ccss"); expect(url).toContain("q=intern+frontend");
    expect(items[0]).toMatchObject({ title: "React Intern", subtitle: "Co · Remote", match: 80, matched: ["react"], fresh: "new", date: "2026-12-18" });
  });

  it("drops cards without a safe link", async () => {
    get.mockResolvedValue({ results: [card({ url: "" }), card({ id: "x:2" })] });
    expect((await backendFeed("jobs")({ q: "", topic: "" })).map((i) => i.id)).toEqual(["x:2"]);
  });

  it("returns an empty list (not a crash) when the backend sends nothing", async () => {
    get.mockResolvedValue(undefined);
    expect(await backendFeed("courses")({ q: "sql", topic: "" })).toEqual([]);
  });
});

describe("backendFeed notices", () => {
  it("tells the student when a source is down but still shows the rest", async () => {
    get.mockResolvedValue({ results: [card()], errors: [{ source: "remotive" }], stale_sources: [] });
    const feed = backendFeed("jobs");
    await feed({ q: "", topic: "" });
    expect(feed.notice).toContain("remotive is not answering");
    get.mockResolvedValue({ results: [card()], errors: [], stale_sources: [] });
    await feed({ q: "", topic: "" });
    expect(feed.notice).toBe("");
  });
});
