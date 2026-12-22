import { describe, expect, it } from "vitest";
import { parseGitHub } from "./platforms";

describe("parseGitHub", () => {
  it("reads usernames and links", () => {
    expect(parseGitHub("@dhananjaysarn")).toEqual({ user: "dhananjaysarn" });
    expect(parseGitHub("https://github.com/dhananjaysarn/")).toEqual({ user: "dhananjaysarn" });
    for (const url of ["https://github.com/dhananjaysarn/Studify", "github.com/dhananjaysarn/Studify.git", "git@github.com:dhananjaysarn/Studify.git"])
      expect(parseGitHub(url)).toEqual({ user: "dhananjaysarn", repo: "Studify" });
  });
  it("rejects other sites", () => {
    expect(parseGitHub("https://gitlab.com/a/b")).toBeNull();
  });
});
