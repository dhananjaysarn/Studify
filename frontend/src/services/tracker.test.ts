import { describe, expect, it } from "vitest";
import { liveEntries, mergeTracker, type Tracked } from "./tracker";

const e = (updated: number, o = {}) => ({ item: { id: "a", title: "T", url: "https://x.org", source: "s" }, feed: "jobs", status: "Saved", updated, ...o });

describe("mergeTracker", () => {
  it("keeps cards saved on either device", () => {
    const m = mergeTracker({ a: e(1) } as Tracked, { b: e(2) } as Tracked);
    expect(Object.keys(m).sort()).toEqual(["a", "b"]);
  });
  it("the newest change wins, including a stage change", () => {
    const m = mergeTracker({ a: e(1, { status: "Saved" }) } as Tracked, { a: e(5, { status: "Interview" }) } as Tracked);
    expect(m.a.status).toBe("Interview");
    expect(mergeTracker({ a: e(9, { status: "Offer" }) } as Tracked, { a: e(5) } as Tracked).a.status).toBe("Offer");
  });
  it("a removal on one device beats an older save on the other", () => {
    const m = mergeTracker({ a: e(1) } as Tracked, { a: e(4, { removed: true }) } as Tracked);
    expect(liveEntries(m)).toHaveLength(0);
  });
});
