/** Role → skills and starter guidance. Used by the Career page (no AI key or internet needed). */
export interface RoleGuide {
  skills: string[];
  project: string;
  certificate: string;
  tip: string;
}

export const ROLE_GUIDES: Record<string, RoleGuide> = {
  "Full-Stack Developer": {
    skills: ["HTML", "CSS", "JavaScript", "React", "Node.js", "Django", "SQL", "Git", "REST API", "Docker"],
    project: "A full-stack app with login, a database and a deployed API (for example a task or expense tracker).",
    certificate: "Meta Front-End or Back-End Developer, or freeCodeCamp Full-Stack.",
    tip: "Deploy every project and keep the live link on your resume.",
  },
  "Frontend Developer": {
    skills: ["HTML", "CSS", "JavaScript", "TypeScript", "React", "Tailwind", "Git", "Accessibility", "REST API"],
    project: "A responsive, accessible multi-page site that talks to a public API.",
    certificate: "Meta Front-End Developer or freeCodeCamp Responsive Web Design.",
    tip: "Recreate three real websites pixel by pixel to sharpen your layout skills.",
  },
  "Backend Developer": {
    skills: ["Python", "Django", "Node.js", "SQL", "REST API", "Git", "Docker", "Linux", "Testing"],
    project: "A REST API with authentication, tests and a Postgres database.",
    certificate: "Meta Back-End Developer or AWS Cloud Practitioner.",
    tip: "Write tests for your endpoints. Recruiters notice it.",
  },
  "Data Analyst": {
    skills: ["Excel", "SQL", "Python", "Pandas", "Data Visualization", "Statistics", "Power BI", "Tableau"],
    project: "A dashboard that answers a real question from a public dataset.",
    certificate: "Google Data Analytics or Microsoft PL-300.",
    tip: "Explain what decision your analysis supports, not only the chart.",
  },
  "Data Scientist": {
    skills: ["Python", "Pandas", "NumPy", "Statistics", "Machine Learning", "SQL", "Data Visualization", "Git"],
    project: "An end-to-end ML project: clean data, train, evaluate, then serve a simple demo.",
    certificate: "DeepLearning.AI Machine Learning Specialization.",
    tip: "Show how you checked your model, not just the final accuracy.",
  },
  "DevOps / Cloud Engineer": {
    skills: ["Linux", "Git", "Docker", "AWS", "CI/CD", "Networking", "Python", "Terraform"],
    project: "Containerise an app and deploy it with an automated pipeline.",
    certificate: "AWS Cloud Practitioner, then AWS Solutions Architect Associate.",
    tip: "Document your pipeline in the README with a diagram.",
  },
  "Mobile App Developer": {
    skills: ["JavaScript", "React Native", "Kotlin", "Flutter", "REST API", "Git", "UI Design"],
    project: "A mobile app with offline storage and a published APK or TestFlight build.",
    certificate: "Google Associate Android Developer path or Meta React Native.",
    tip: "Test on a real phone early and often.",
  },
  "UI/UX Designer": {
    skills: ["Figma", "User Research", "Wireframing", "Prototyping", "Design Systems", "Accessibility", "HTML", "CSS"],
    project: "A case study: problem, research, wireframes, prototype and test results.",
    certificate: "Google UX Design Certificate.",
    tip: "Portfolios win interviews. Show your process, not only final screens.",
  },
  "Cybersecurity Analyst": {
    skills: ["Networking", "Linux", "Python", "Security Fundamentals", "Cryptography", "SIEM", "Git"],
    project: "A home lab that captures traffic and detects a simulated attack.",
    certificate: "CompTIA Security+ or Google Cybersecurity Certificate.",
    tip: "Practice on TryHackMe or Hack The Box and write up what you learn.",
  },
  "Embedded / IoT Engineer": {
    skills: ["C", "C++", "Arduino", "ESP32", "Sensors", "MQTT", "Python", "Git", "Electronics"],
    project: "A sensor node that sends data over MQTT to a live dashboard.",
    certificate: "Coursera Introduction to Embedded Systems or Arduino fundamentals.",
    tip: "Publish a short demo video and your circuit diagram with the code.",
  },
  "Software Tester / QA": {
    skills: ["Testing", "Selenium", "Python", "SQL", "Git", "API Testing", "Postman", "CI/CD"],
    project: "An automated test suite for a public web app, run in CI.",
    certificate: "ISTQB Foundation Level.",
    tip: "Learn to write clear bug reports. It is half of the job.",
  },
};

export const ROLE_NAMES = Object.keys(ROLE_GUIDES);

/** Closest known role for free text such as "Full-Stack Developer at a product company". */
export function resolveRole(text: string): string {
  const t = (text || "").toLowerCase().replace(/[^a-z ]/g, " ");
  const exact = ROLE_NAMES.find((r) => r.toLowerCase() === (text || "").trim().toLowerCase());
  if (exact) return exact;
  const words = t.split(/\s+/).filter((w) => w.length > 2);
  let best = ROLE_NAMES[0];
  let bestScore = 0;
  for (const role of ROLE_NAMES) {
    const rw = role.toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/);
    const compact = rw.join("");
    // whole-word hit = 2 points; partial hit ("cyber" in "cybersecurity") = 1 point
    const score = words.reduce((sum, w) => sum + (rw.includes(w) ? 2 : w.length >= 4 && compact.includes(w) ? 1 : 0), 0);
    if (score > bestScore) { best = role; bestScore = score; }
  }
  return best;
}

const norm = (s: string) => s.toLowerCase().replace(/[.\s-]/g, "");

/** True when the student's skill names include the wanted skill (loose match: "reactjs" ~ "react"). */
export function hasSkill(wanted: string, mine: { name: string; progress: number }[], minProgress = 20): boolean {
  const w = norm(wanted);
  return mine.some((m) => {
    const n = norm(m.name);
    return m.progress >= minProgress && n.length > 1 && (n === w || n.includes(w) || w.includes(n));
  });
}
