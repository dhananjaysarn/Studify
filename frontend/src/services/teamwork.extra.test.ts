import { describe, expect, it } from "vitest";
import { daysLeftText, fileSizeText } from "./teamwork";

describe("daysLeftText", () => {
  const today = new Date(2026, 11, 13); // 13 Dec 2026
  it("counts days around today", () => {
    expect(daysLeftText("2026-12-13", today)).toBe("due today");
    expect(daysLeftText("2026-12-14", today)).toBe("1 day left");
    expect(daysLeftText("2026-12-20", today)).toBe("7 days left");
    expect(daysLeftText("2026-12-12", today)).toBe("1 day ago");
    expect(daysLeftText("2026-12-01", today)).toBe("12 days ago");
    expect(daysLeftText(null, today)).toBe("");
  });
});

describe("fileSizeText", () => {
  it("formats sizes", () => {
    expect(fileSizeText(512)).toBe("512 B");
    expect(fileSizeText(2048)).toBe("2 KB");
    expect(fileSizeText(2 * 1024 * 1024)).toBe("2.0 MB");
  });
});
