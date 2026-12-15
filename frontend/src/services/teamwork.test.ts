import { describe, expect, it } from "vitest";
import { PLAN_SECTIONS } from "./teamwork";

describe("startup plan sections", () => {
  it("match the backend keys exactly (backend ProjectPlan.KEYS)", () => {
    expect(PLAN_SECTIONS.map((s) => s.key)).toEqual(["problem", "audience", "solution", "business_model", "mvp", "pitch", "next_30_days"]);
  });
  it("each has a label and a helpful hint", () => {
    for (const s of PLAN_SECTIONS) { expect(s.label.length).toBeGreaterThan(2); expect(s.hint.length).toBeGreaterThan(15); }
  });
});
