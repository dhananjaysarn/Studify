import { describe, expect, it } from "vitest";
import { PASSWORD_RULES, passwordMeetsRules } from "./passwordRules";

describe("password rules (only: small letter, capital letter, number, special symbol)", () => {
  it("accepts a short password that has all four", () => {
    expect(passwordMeetsRules("Aa1!")).toBe(true);
  });
  it.each([
    ["no capital", "alllower1!"],
    ["no small letter", "ALLUPPER1!"],
    ["no number", "NoNumber!!"],
    ["no special symbol", "NoSpecial123"],
    ["empty", ""],
  ])("rejects %s", (_label, pw) => {
    expect(passwordMeetsRules(pw)).toBe(false);
  });
  it("has exactly four rules and no length rule", () => {
    expect(PASSWORD_RULES.map((r) => r.id)).toEqual(["lower", "upper", "number", "special"]);
  });
  it("treats spaces and unicode symbols as special characters", () => {
    expect(passwordMeetsRules("Ab1 ")).toBe(true);
    expect(passwordMeetsRules("Ab1€")).toBe(true);
  });
});
