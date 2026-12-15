import * as F from "../services/liveFeeds";
import type { FeedFn, FeedItem } from "../services/liveFeeds";

export type Opt = { value: string; label: string };
export type FeedDef = {
  id: string; label: string; icon: string; hint: string; fetch: FeedFn;
  topics?: Opt[]; topicLabel?: string; dated?: boolean; clientSearch?: boolean; sourceName: string; sourceUrl: string;
  placeholder?: string; ai?: (i: FeedItem) => string; aiLabel?: string;
};

const LANGS: Opt[] = [{ value: "", label: "Any language" }, { value: "javascript", label: "JavaScript" }, { value: "typescript", label: "TypeScript" }, { value: "python", label: "Python" }, { value: "java", label: "Java" }, { value: "c++", label: "C++" }, { value: "go", label: "Go" }];
const SUBJECTS: Opt[] = ["Mathematics", "Physics", "Chemistry", "Biology", "Computer science", "Electronics", "Economics", "Engineering"].map((s) => ({ value: s, label: s }));

export const discoverFeeds: FeedDef[] = [
  { id: "jobs", label: "Jobs & internships", icon: "💼", hint: "Real openings from Remotive and Arbeitnow, newest first.", fetch: F.jobs, dated: true, sourceName: "Remotive", sourceUrl: "https://remotive.com",
    topicLabel: "Role", topics: [{ value: "", label: "All roles" }, { value: "intern", label: "Internships" }, { value: "frontend", label: "Frontend" }, { value: "backend", label: "Backend" }, { value: "data", label: "Data" }, { value: "design", label: "Design" }, { value: "devops", label: "DevOps" }],
    placeholder: "Search jobs (e.g. react, python, analyst)", aiLabel: "Prep me", ai: (i) => `I want to apply for "${i.title}" (${i.subtitle}). Tell me which skills to show, and write a 5-line application message.` },
  { id: "hack", label: "Hackathons", icon: "🏆", hint: "Open and upcoming hackathons from Devpost with deadlines and prizes.", fetch: F.hackathons, dated: false, sourceName: "Devpost", sourceUrl: "https://devpost.com/hackathons",
    placeholder: "Search hackathons (e.g. AI, health)", aiLabel: "Plan it", ai: (i) => `Help me prepare for the hackathon "${i.title}": team roles, a 2-day plan and an idea that fits a student.` },
  { id: "issues", label: "Open-source starters", icon: "🌱", hint: "Fresh 'good first issue' tickets: your first real contribution.", fetch: F.issues, dated: true, sourceName: "GitHub", sourceUrl: "https://github.com/topics/good-first-issue",
    topicLabel: "Language", topics: LANGS, placeholder: "Add keywords (e.g. docs, ui)", aiLabel: "How to fix", ai: (i) => `Explain how a beginner can approach this GitHub issue: "${i.title}" in ${i.subtitle}. Give steps.` },
  { id: "repos", label: "Trending projects", icon: "🔥", hint: "Active repositories to study, star or contribute to.", fetch: F.repos, dated: true, sourceName: "GitHub", sourceUrl: "https://github.com/trending",
    topicLabel: "Language", topics: LANGS, placeholder: "Search projects (e.g. chatbot, portfolio)", aiLabel: "Learn from it", ai: (i) => `I want to learn from the repo ${i.title}. What should I read first and what can I build from it?` },
  { id: "news", label: "Tech news", icon: "📰", hint: "What the tech community discussed this week.", fetch: F.news, dated: true, sourceName: "Hacker News", sourceUrl: "https://news.ycombinator.com",
    topicLabel: "Type", topics: [{ value: "", label: "Top stories" }, { value: "show_hn", label: "Show HN (projects)" }, { value: "ask_hn", label: "Ask HN (questions)" }], placeholder: "Search news (e.g. AI, startup)", aiLabel: "Explain", ai: (i) => `Explain "${i.title}" in simple words for a student and say why it matters.` },
  { id: "reads", label: "Articles", icon: "📚", hint: "This week's top tutorials and career posts from DEV.", fetch: F.articles, dated: true, clientSearch: true, sourceName: "DEV", sourceUrl: "https://dev.to",
    topicLabel: "Topic", topics: [{ value: "", label: "All topics" }, { value: "beginners", label: "Beginners" }, { value: "career", label: "Career" }, { value: "webdev", label: "Web dev" }, { value: "python", label: "Python" }, { value: "ai", label: "AI" }, { value: "productivity", label: "Productivity" }],
    placeholder: "Filter these articles", aiLabel: "Summarise", ai: (i) => `Give me flash notes on the article "${i.title}".` },
];

export const learnFeeds = (mySubjects: string[] = []): FeedDef[] => {
  const subj: Opt[] = [...new Set([...mySubjects, ...SUBJECTS.map((s) => s.value)])].slice(0, 14).map((s) => ({ value: s, label: s }));
  return [
    { id: "doubts", label: "Live doubts", icon: "❓", hint: "Questions students are asking right now. Open one to read the answers.", fetch: F.doubts, dated: true, sourceName: "Stack Exchange", sourceUrl: "https://stackexchange.com/sites",
      topicLabel: "Subject", topics: [{ value: "stackoverflow", label: "Programming" }, { value: "math", label: "Maths" }, { value: "physics", label: "Physics" }, { value: "chemistry", label: "Chemistry" }, { value: "electronics", label: "Electronics" }, { value: "cs", label: "Computer science" }, { value: "biology", label: "Biology" }, { value: "stats", label: "Statistics" }],
      placeholder: "Search a doubt (e.g. recursion, integration)", aiLabel: "Explain", ai: (i) => `Explain this student doubt step by step: "${i.title}".` },
    { id: "research", label: "New research", icon: "🔬", hint: "Newly published open-access papers with free PDFs.", fetch: F.papers, dated: true, sourceName: "OpenAlex", sourceUrl: "https://openalex.org",
      topicLabel: "Subject", topics: subj, placeholder: "Search papers (e.g. machine learning)", aiLabel: "Flash notes", ai: (i) => `Give me flash notes on this paper in simple words: "${i.title}".` },
    { id: "books", label: "Free books", icon: "📖", hint: "Books you can read or borrow free online.", fetch: F.books, dated: false, sourceName: "Open Library", sourceUrl: "https://openlibrary.org",
      topicLabel: "Subject", topics: subj, placeholder: "Search books or authors", aiLabel: "Is it good?", ai: (i) => `Is the book "${i.title}" suitable for a first-year student? What chapters matter most?` },
    { id: "explain", label: "Explainers", icon: "💡", hint: "Quick, cited summaries from Wikipedia.", fetch: F.explainers, dated: false, sourceName: "Wikipedia", sourceUrl: "https://wikipedia.org",
      topicLabel: "Subject", topics: [{ value: "", label: "Any subject" }, ...subj], placeholder: "Type a topic (e.g. Fourier transform)", aiLabel: "Quiz me", ai: (i) => `Make a 5-question quiz on "${i.title}".` },
    { id: "tutorials", label: "Tutorials", icon: "🎓", hint: "Top beginner tutorials this week.", fetch: F.articles, dated: true, clientSearch: true, sourceName: "DEV", sourceUrl: "https://dev.to",
      topicLabel: "Topic", topics: [{ value: "beginners", label: "Beginners" }, { value: "tutorial", label: "Tutorials" }, { value: "python", label: "Python" }, { value: "javascript", label: "JavaScript" }, { value: "computerscience", label: "Computer science" }, { value: "ai", label: "AI" }],
      placeholder: "Filter tutorials", aiLabel: "Summarise", ai: (i) => `Give me flash notes on "${i.title}".` },
  ];
};

export const growFeeds = (skills: string[], role: string): FeedDef[] => {
  const mine: Opt[] = skills.slice(0, 10).map((s) => ({ value: s, label: s }));
  return [
    { id: "g-jobs", label: `Openings for ${role || "me"}`, icon: "💼", hint: "Live openings that match your target role. Pick one of your skills to narrow them.", fetch: (x) => F.jobs({ ...x, q: x.q || role }), dated: true, sourceName: "Remotive", sourceUrl: "https://remotive.com",
      topicLabel: "My skill", topics: [{ value: "", label: "Any skill" }, { value: "intern", label: "Internships" }, ...mine], placeholder: `Search (default: ${role || "your role"})`, aiLabel: "Am I ready?", ai: (i) => `Compare my skills with this opening: "${i.title}" at ${i.subtitle}. What is my gap and what should I do this week?` },
    { id: "g-issues", label: "Practise on real code", icon: "🌱", hint: "Beginner-friendly GitHub issues to build proof of skill.", fetch: F.issues, dated: true, sourceName: "GitHub", sourceUrl: "https://github.com/topics/good-first-issue",
      topicLabel: "Language", topics: LANGS, placeholder: "Add keywords", aiLabel: "Guide me", ai: (i) => `Guide me through solving this issue: "${i.title}" in ${i.subtitle}.` },
    { id: "g-reads", label: "Level-up reads", icon: "📈", hint: "Top posts on productivity, careers and learning.", fetch: F.articles, dated: true, clientSearch: true, sourceName: "DEV", sourceUrl: "https://dev.to",
      topicLabel: "Topic", topics: [{ value: "productivity", label: "Productivity" }, { value: "career", label: "Career" }, { value: "beginners", label: "Beginners" }, { value: "learning", label: "Learning" }, { value: "codenewbie", label: "New to coding" }],
      placeholder: "Filter these posts", aiLabel: "Make it a habit", ai: (i) => `Turn the advice in "${i.title}" into a 3-step daily habit for me.` },
    { id: "g-repos", label: "Projects to learn from", icon: "🔥", hint: "Active repositories you can read, fork and extend for your portfolio.", fetch: F.repos, dated: true, sourceName: "GitHub", sourceUrl: "https://github.com/trending",
      topicLabel: "Language", topics: LANGS, placeholder: "Search projects", aiLabel: "Portfolio idea", ai: (i) => `Suggest a portfolio project inspired by ${i.title}, scoped for 2 weeks.` },
    { id: "g-news", label: "Career & tech news", icon: "📰", hint: "What professionals are discussing this week.", fetch: F.news, dated: true, sourceName: "Hacker News", sourceUrl: "https://news.ycombinator.com",
      topicLabel: "Type", topics: [{ value: "", label: "Top stories" }, { value: "show_hn", label: "Show HN" }, { value: "ask_hn", label: "Ask HN" }], placeholder: "Search news", aiLabel: "Why it matters", ai: (i) => `Why does "${i.title}" matter for my career as a student?` },
  ];
};
