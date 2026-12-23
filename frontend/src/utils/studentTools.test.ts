import { describe, expect, it } from "vitest";
import { daysLeft, weightedAverage } from "./studentTools";

describe("student tools", () => {
  it("weights by credits and skips empty rows", () => {
    expect(weightedAverage([{ score: "8", credits: "20" }, { score: "9", credits: "10" }, { score: "", credits: "5" }])).toBe(8.33);
    expect(weightedAverage([{ score: "", credits: "" }])).toBeNull();
  });
  it("counts days to a due date", () => {
    expect(daysLeft("2027-01-02", new Date(2026, 11, 31, 23, 0))).toBe(2);
  });
});
