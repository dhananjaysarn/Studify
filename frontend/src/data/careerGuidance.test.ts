import { describe, expect, it } from "vitest";
import { ROLE_GUIDES, ROLE_NAMES, hasSkill, resolveRole } from "./careerGuidance";

describe("resolveRole", () => {
  it("returns exact role names unchanged", () => {
    expect(resolveRole("Data Analyst")).toBe("Data Analyst");
  });
  it("maps free text to the closest role", () => {
    expect(resolveRole("frontend dev at a startup")).toBe("Frontend Developer");
    expect(resolveRole("I want to become a data scientist")).toBe("Data Scientist");
    expect(resolveRole("cyber security")).toBe("Cybersecurity Analyst");
  });
  it("falls back to a valid role for empty or unknown text", () => {
    expect(ROLE_NAMES).toContain(resolveRole(""));
    expect(ROLE_NAMES).toContain(resolveRole("astronaut"));
  });
});

describe("hasSkill", () => {
  const mine = [{ name: "React.js", progress: 60 }, { name: "Node", progress: 10 }, { name: "SQL", progress: 80 }];
  it("matches loosely (react vs React.js) and ignores case", () => {
    expect(hasSkill("React", mine)).toBe(true);
    expect(hasSkill("sql", mine)).toBe(true);
  });
  it("ignores skills below the minimum progress", () => {
    expect(hasSkill("Node.js", mine)).toBe(false);
    expect(hasSkill("Node.js", mine, 5)).toBe(true);
  });
  it("does not match unrelated skills", () => {
    expect(hasSkill("Docker", mine)).toBe(false);
  });
});

describe("role guides", () => {
  it.each(ROLE_NAMES)("%s has skills, a project idea, a certificate and a tip", (role) => {
    const g = ROLE_GUIDES[role];
    expect(g.skills.length).toBeGreaterThanOrEqual(6);
    expect(new Set(g.skills).size).toBe(g.skills.length);
    expect(g.project.length).toBeGreaterThan(10);
    expect(g.certificate.length).toBeGreaterThan(5);
    expect(g.tip.length).toBeGreaterThan(5);
  });
});
