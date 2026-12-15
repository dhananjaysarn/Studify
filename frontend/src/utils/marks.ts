export type Subject = { name: string; obtained: number; max: number };

export const overallPercent = (subjects: Subject[]): number | null => {
  const max = subjects.reduce((t, s) => t + s.max, 0);
  return max > 0 ? Math.round((subjects.reduce((t, s) => t + s.obtained, 0) * 1000) / max) / 10 : null;
};

/** Typical Indian grading bands. Boards differ, so the UI says to check your own. */
export const classOf = (p: number) => (p >= 75 ? "Distinction" : p >= 60 ? "First class" : p >= 50 ? "Second class" : p >= 40 ? "Pass" : "Below pass mark");

export type Need = { kind: "done" } | { kind: "impossible"; best: number } | { kind: "need"; marks: number };

/** Marks still needed in the final exam to reach a target overall percentage.
 *  `got`/`outOf` = marks already earned (internals, practicals); `finalMax` = final exam total. */
export function neededInFinal(got: number, outOf: number, finalMax: number, targetPct: number): Need {
  const needed = Math.ceil((targetPct * (outOf + finalMax)) / 100 - got - 1e-9);
  if (needed <= 0) return { kind: "done" };
  if (needed > finalMax) return { kind: "impossible", best: Math.round(((got + finalMax) * 1000) / (outOf + finalMax)) / 10 };
  return { kind: "need", marks: needed };
}

/** SGPA = sum(credit x grade point) / sum(credits). */
export function sgpa(rows: { credits: number; gradePoint: number }[]): number | null {
  const c = rows.reduce((t, r) => t + r.credits, 0);
  return c > 0 ? Math.round((rows.reduce((t, r) => t + r.credits * r.gradePoint, 0) * 100) / c) / 100 : null;
}
