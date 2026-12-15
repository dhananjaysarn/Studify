import type { ScheduleInput } from "../store/studyProfile";

const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); };
const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export type Block = { start: string; end: string; label: string; kind: "study" | "college" | "rest" | "personal" };

/** Builds a daily routine from the Profile schedule. Weak subjects get the longest slots, free evening first. */
export function buildRoutine(s: ScheduleInput): Block[] {
  const subs = s.subjects.split(",").map((x) => x.trim()).filter(Boolean);
  const weak = s.weakSubjects.split(",").map((x) => x.trim()).filter(Boolean);
  const queue = [...weak, ...subs.filter((x) => !weak.includes(x))];
  const blocks: Block[] = [
    { start: s.wake, end: fmt(toMin(s.wake) + 60), label: "Morning routine & breakfast", kind: "personal" },
    { start: s.collegeStart, end: s.collegeEnd, label: "College / classes", kind: "college" },
  ];
  let cursor = toMin(s.collegeEnd) + 60; // 1h break after college
  blocks.push({ start: s.collegeEnd, end: fmt(cursor), label: "Rest, snack, travel", kind: "rest" });
  let remaining = Math.max(0, Math.round(s.studyHours * 60));
  let i = 0;
  const limit = toMin(s.sleep) - 60;
  while (remaining > 0 && cursor + 25 <= limit && queue.length) {
    const subject = queue[i % queue.length];
    const len = Math.min(weak.includes(subject) ? 50 : 35, remaining);
    blocks.push({ start: fmt(cursor), end: fmt(cursor + len), label: `Study: ${subject}`, kind: "study" });
    cursor += len; remaining -= len;
    if (remaining > 0) { blocks.push({ start: fmt(cursor), end: fmt(cursor + 10), label: "Break (Pomodoro)", kind: "rest" }); cursor += 10; }
    i++;
  }
  blocks.push({ start: fmt(Math.max(cursor, limit)), end: s.sleep, label: "Wind down, revise today's notes", kind: "personal" });
  return blocks;
}
