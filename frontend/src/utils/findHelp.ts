export type Help = { icon: string; label: string; to: string; words: string };

export const HELPS: Help[] = [
  { icon: "📝", label: "Make notes", to: "/learn?tab=notes", words: "note notes write revise syllabus" },
  { icon: "📄", label: "Exam papers", to: "/learn?tab=papers", words: "exam paper previous old question test" },
  { icon: "🤖", label: "Solve a doubt", to: "/ai-brain", words: "doubt explain understand ai question confused quiz" },
  { icon: "🗓️", label: "Timetable", to: "/learn?tab=schedule", words: "timetable class schedule time plan attendance" },
  { icon: "💼", label: "Find internship or job", to: "/discover", words: "job internship hackathon scholarship opening apply money" },
  { icon: "📑", label: "Build resume", to: "/career?tab=resume", words: "resume cv biodata" },
  { icon: "🎤", label: "Practise interview", to: "/career?tab=interview", words: "interview hr placement viva" },
  { icon: "🛠️", label: "Make a project", to: "/build", words: "project github code team" },
];

/** Returns the tools whose words match what the student typed. */
export function findHelp(text: string): Help[] {
  const words = text.toLowerCase().match(/[a-z]{2,}/g) ?? [];
  return HELPS.map((h) => ({ h, score: words.filter((w) => w.length > 2 && h.words.split(" ").some((k) => k.startsWith(w) || w.startsWith(k))).length }))
    .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.h);
}
