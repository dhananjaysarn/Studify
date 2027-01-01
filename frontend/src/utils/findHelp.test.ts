import { describe, expect, it } from "vitest";
import { findHelp } from "./findHelp";

describe("findHelp", () => {
  it("sends a problem to the right tool", () => {
    expect(findHelp("I need an internship")[0].to).toBe("/discover");
    expect(findHelp("my resume")[0].to).toBe("/career?tab=resume");
  });
  it("returns nothing for unknown words", () => {
    expect(findHelp("zzzz")).toEqual([]);
  });
});
