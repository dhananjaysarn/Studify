import { describe, expect, it } from "vitest";
import { PASSWORD_RULES, passwordMeetsRules } from "./passwordRules";

describe("password rules (8+ characters, small letter, capital letter, number, special symbol)", () => {
  it("rejects a short password even with every character type", () => {
    expect(passwordMeetsRules("Aa1!")).toBe(false);
    expect(passwordMeetsRules("Aa1!aaaa")).toBe(true);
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
  it("lists the character rules first, then the length rule", () => {
    expect(PASSWORD_RULES.map((r) => r.id)).toEqual(["lower", "upper", "number", "special", "length"]);
  });
  it("treats spaces and unicode symbols as special characters", () => {
    expect(passwordMeetsRules("Abcdef1 ")).toBe(true);
    expect(passwordMeetsRules("Abcdef1€")).toBe(true);
  });
});
