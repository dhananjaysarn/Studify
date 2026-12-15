import { describe, expect, it } from "vitest";
import { ROLE_NAMES } from "./careerGuidance";
import { BEHAVIORAL, TECHNICAL, nextQuestion, questionsFor } from "./interviewQuestions";

describe("interview question bank", () => {
  it("has technical questions for every career role", () => {
    for (const role of ROLE_NAMES) expect(TECHNICAL[role]?.length, role).toBeGreaterThanOrEqual(5);
  });
  it("has unique ids and a tip for each question", () => {
    const ids = [...BEHAVIORAL, ...Object.values(TECHNICAL).flat()].map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of [...BEHAVIORAL, ...Object.values(TECHNICAL).flat()]) { expect(q.text.endsWith("?") || q.text.endsWith(".")).toBe(true); expect(q.tip.length).toBeGreaterThan(20); }
  });
  it("mixes technical and behavioural questions, role first", () => {
    const qs = questionsFor("Data Analyst");
    expect(qs).toHaveLength(13);
    expect(qs[0].kind).toBe("technical");
    expect(qs[1].kind).toBe("behavioral");
  });
  it("walks through the questions and wraps around", () => {
    const qs = questionsFor("Backend Developer");
    expect(nextQuestion(qs, [])?.id).toBe(qs[0].id);
    expect(nextQuestion(qs, [qs[0].id])?.id).toBe(qs[1].id);
    expect(nextQuestion(qs, [qs[0].id], [qs[1].id])?.id).toBe(qs[2].id); // skipped ones come later
    expect(nextQuestion(qs, qs.map((q) => q.id))?.id).toBe(qs[0].id);
    expect(nextQuestion([], [])).toBeNull();
  });
});
