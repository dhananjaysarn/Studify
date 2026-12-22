import { describe, expect, it } from "vitest";
import { apiList, idText, number, text } from "./appHelpers";
import { mapCertifications, mapGoals, mapMaterials, mapNotes, mapNotifications, mapOpportunities, mapPaperAttempts, mapPracticalSubmissions, mapProfile, mapProjects, mapRoadmap, mapSavedPaperIds, mapSkills, mapTasks, unwrapProfile } from "./appMappers";
import type { Student } from "../types";

const student = { id: "old", name: "Old", email: "", phone: "", location: "", college: "", course: "", level: "", semester: "", about: "", profileCompleteness: 10, targetRole: "" } as Student;

describe("helpers", () => {
  it("apiList accepts a plain list or a paged { results } answer, and nothing else", () => {
    expect(apiList([{ a: 1 }])).toEqual([{ a: 1 }]);
    expect(apiList({ results: [{ a: 2 }] })).toEqual([{ a: 2 }]);
    expect(apiList(null)).toEqual([]);
    expect(apiList("x")).toEqual([]);
  });
  it("text, idText and number fall back instead of throwing", () => {
    expect(text(undefined, "dflt")).toBe("dflt");
    expect(idText(7)).toBe("7");
    expect(number("abc", 5)).toBe(5);
  });
});

describe("profile mappers", () => {
  it("reads both `{...}` and `{ data: {...} }` and keeps the old value when a field is missing", () => {
    const a = mapProfile({ name: "Asha", profile_completeness: 80 }, student);
    const b = mapProfile({ data: { name: "Asha", profile_completeness: 80 } }, student);
    expect(a).toEqual(b);
    expect(a).toMatchObject({ id: "old", name: "Asha", profileCompleteness: 80 });
    expect(unwrapProfile({ data: { x: 1 } })).toEqual({ x: 1 });
  });
  it("notifications get safe defaults", () => {
    expect(mapNotifications({ results: [{ id: 3, title: "Hi" }] })).toEqual([{ id: "3", type: "learning", title: "Hi", detail: "", timestamp: "", read: false }]);
  });
});

describe("study mappers", () => {
  it("notes and materials keep tags as strings and read either date field", () => {
    expect(mapNotes([{ id: 1, title: "N", tags: [1, "b"], updatedAt: "d" }])[0]).toMatchObject({ id: "1", tags: ["1", "b"], updatedAt: "d", favorite: false });
    expect(mapMaterials([{ id: 2, title: "M", created_at: "c" }])[0]).toMatchObject({ id: "2", type: "Notes", date: "c", saved: false });
  });
  it("tasks, saved papers and practicals", () => {
    expect(mapTasks([{ id: 1, title: "T", completed: 1, due_date: "x" }])[0]).toMatchObject({ priority: "medium", completed: true, dueDate: "x" });
    expect(mapSavedPaperIds([{ paper_id: 9 }])).toEqual(["9"]);
    expect(mapPracticalSubmissions([{ practical_id: "p1", code: "c", status: "done" }])).toEqual({ p1: { practicalId: "p1", code: "c", output: "", status: "done", lastTestedAt: undefined, notes: undefined } });
  });
  it("paper attempts keep only real payload objects", () => {
    expect(mapPaperAttempts([{ payload: { id: "a" } }, { payload: null }, { payload: "x" }])).toEqual([{ id: "a" }]);
  });
});

describe("career mappers", () => {
  it("opportunities are joined with the student's own application", () => {
    const out = mapOpportunities(
      [
        { id: 1, title: "Intern" },
        { id: 2, title: "Other" },
      ],
      [{ id: 10, opportunity: 1, status: "Applied" }]
    );
    expect(out[0]).toMatchObject({ id: "1", applicationId: "10", applicationStatus: "Applied", type: "Course" });
    expect(out[1]).toMatchObject({ applicationId: "", applicationStatus: "New" });
  });
  it("skills, goals, roadmap, projects and certificates fall back to safe defaults", () => {
    expect(mapSkills([{ id: 1, name: "SQL" }])[0]).toMatchObject({ progress: 0, target: 100 });
    expect(mapGoals([{ id: 1, title: "G" }])[0]).toMatchObject({ category: "personal", status: "not_started", priority: "medium" });
    expect(mapRoadmap([{ id: 1, title: "R" }])[0]).toMatchObject({ status: "Planned", stage: 1, dependencies: [] });
    expect(mapProjects([{ id: 1, name: "P", links: "bad" }])[0].links).toEqual([]);
    expect(mapCertifications([{ id: 1, name: "C", official_url: "u" }])[0]).toMatchObject({ status: "Planned", officialUrl: "u" });
  });
});
