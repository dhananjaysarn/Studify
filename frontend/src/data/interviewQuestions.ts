/** Interview practice bank: 8 questions every interview has + 5 technical questions per role. */
export interface InterviewQuestion { id: string; text: string; tip: string; kind: "behavioral" | "technical" }

const b = (id: string, text: string, tip: string): InterviewQuestion => ({ id: `b-${id}`, text, tip, kind: "behavioral" });
const t = (role: string, n: number, text: string, tip: string): InterviewQuestion => ({ id: `t-${role}-${n}`, text, tip, kind: "technical" });

export const BEHAVIORAL: InterviewQuestion[] = [
  b("intro", "Tell me about yourself.", "60 to 90 seconds: who you are now (course, skills), one proof (project), and why this role. Not your life story."),
  b("project", "Describe a project you are proud of.", "Problem, your exact part, what you built, the result. Name the tools and one thing that went wrong."),
  b("team", "Tell me about a time you disagreed with a teammate.", "Use STAR: Situation, Task, Action, Result. Show you listened and the team won, not that you 'won'."),
  b("fail", "Tell me about a mistake or failure.", "Pick a real, small-to-medium one. Spend most of the time on what you changed afterwards."),
  b("deadline", "How do you handle many deadlines at once?", "Describe a real system: list, priority by deadline and impact, ask for help early. Give one example."),
  b("why", "Why do you want this role?", "Connect 2 things the role needs with 2 things you have done. Show you researched the company."),
  b("learn", "Tell me about something you learned quickly.", "Say how you learn: docs, small project, asking. Give the result, for example 'built X in 3 days'."),
  b("questions", "Do you have any questions for us?", "Always ask 2: what does success look like in 3 months, and what will I learn here. Never 'no'."),
];

export const TECHNICAL: Record<string, InterviewQuestion[]> = {
  "Full-Stack Developer": [
    t("fs", 1, "Explain what happens when you type a URL and press Enter.", "DNS, TCP/TLS, HTTP request, server, response, rendering. Mention caching."),
    t("fs", 2, "What is the difference between SQL and NoSQL? When would you pick each?", "Structure and relations vs flexible documents and scale. Give one example project for each."),
    t("fs", 3, "How does authentication with JWT work, and what are its risks?", "Signed token, expiry, refresh. Risks: storage in the browser, no easy revoke."),
    t("fs", 4, "What is REST? How would you design an API for a to-do app?", "Resources, verbs, status codes, pagination. Sketch 4 endpoints."),
    t("fs", 5, "How do you debug a page that loads but shows no data?", "Network tab, status codes, console, backend logs, then the data. Show a method."),
  ],
  "Frontend Developer": [
    t("fe", 1, "What is the virtual DOM and why does React use it?", "Cheap diffing of a JS tree, then minimal real DOM updates."),
    t("fe", 2, "Explain the CSS box model and the difference between flex and grid.", "Content, padding, border, margin. Flex = one dimension, grid = two."),
    t("fe", 3, "What causes unnecessary re-renders in React and how do you avoid them?", "State location, memo, stable props, keys."),
    t("fe", 4, "How do you make a page accessible?", "Semantic HTML, labels, keyboard use, contrast, alt text. Mention a screen reader test."),
    t("fe", 5, "How would you make a slow page faster?", "Measure first (Lighthouse), then images, code splitting, caching."),
  ],
  "Backend Developer": [
    t("be", 1, "What is an index in a database and what is the cost of adding one?", "Faster reads, slower writes, more storage. Mention picking columns used in WHERE/JOIN."),
    t("be", 2, "Explain the N+1 query problem and how to fix it.", "One query per row. Fix with joins or prefetch/select_related."),
    t("be", 3, "How do you secure a REST API?", "Auth, permissions per object, validation, rate limiting, HTTPS, no secrets in code."),
    t("be", 4, "What is the difference between authentication and authorization?", "Who you are vs what you may do. Give one example of each."),
    t("be", 5, "How would you handle a task that takes 5 minutes on a web request?", "Background job and queue, return quickly, poll or notify."),
  ],
  "Data Analyst": [
    t("da", 1, "How do you clean a messy dataset?", "Missing values, duplicates, types, outliers. Say what you decide and why."),
    t("da", 2, "Explain the difference between INNER, LEFT and FULL JOIN.", "Draw two circles. Give one business example for LEFT JOIN."),
    t("da", 3, "How would you find out why sales dropped last month?", "Define the metric, segment (region, product, channel), compare periods, test ideas."),
    t("da", 4, "What makes a good dashboard?", "One question per chart, few colours, clear titles, the decision it supports."),
    t("da", 5, "What is the difference between correlation and causation?", "Example: ice cream and sunburn. Mention experiments or A/B tests."),
  ],
  "Data Scientist": [
    t("ds", 1, "What is overfitting and how do you prevent it?", "Great on training data, bad on new data. Split data, regularisation, simpler model, more data."),
    t("ds", 2, "Explain precision and recall. When does each matter?", "Spam filter vs cancer test. Mention the trade-off and F1."),
    t("ds", 3, "How do you handle imbalanced classes?", "Resampling, class weights, better metrics than accuracy."),
    t("ds", 4, "Walk me through an ML project from start to finish.", "Problem, data, features, baseline, model, evaluation, deploy, monitor."),
    t("ds", 5, "What is the bias-variance trade-off?", "Too simple vs too complex. Show how you find the middle (cross-validation)."),
  ],
  "DevOps / Cloud Engineer": [
    t("do", 1, "What is the difference between a container and a virtual machine?", "Shared kernel and lightweight vs full OS. Give a use for each."),
    t("do", 2, "Explain CI/CD and what your pipeline would run.", "Lint, test, build, deploy, rollback plan."),
    t("do", 3, "How would you find why a server is slow?", "CPU, memory, disk, network, logs, then the app. Show a method."),
    t("do", 4, "What is infrastructure as code and why use it?", "Repeatable, reviewable, versioned. Name Terraform or CloudFormation."),
    t("do", 5, "How do you keep secrets out of a repository?", "Environment variables, secret managers, scanning, rotating leaked keys."),
  ],
  "Mobile App Developer": [
    t("ma", 1, "How do you store data offline in a mobile app?", "Local database or storage, sync when online, conflict rules."),
    t("ma", 2, "What happens when the user rotates the phone or the app goes to background?", "Lifecycle: save state, restore state."),
    t("ma", 3, "How do you keep a list with 10,000 items smooth?", "Virtualised lists, pagination, image caching."),
    t("ma", 4, "Native vs cross-platform: how do you choose?", "Team skills, performance needs, time, device features."),
    t("ma", 5, "How do you handle API errors and slow networks in the UI?", "Loading and retry states, timeouts, clear messages."),
  ],
  "UI/UX Designer": [
    t("ux", 1, "Walk me through your design process on one project.", "Research, problem, ideas, prototype, test, iterate. Show decisions, not only screens."),
    t("ux", 2, "How do you decide between two design options?", "User testing, data, goals, constraints. Say what you would measure."),
    t("ux", 3, "How do you make a design accessible?", "Contrast, text size, focus order, labels, not colour alone."),
    t("ux", 4, "How do you handle feedback you disagree with?", "Ask for the underlying problem, test it, explain your reasoning."),
    t("ux", 5, "Redesign the login screen: what would you check first?", "Where users drop off, errors, password help, mobile use."),
  ],
  "Cybersecurity Analyst": [
    t("cs", 1, "Explain the difference between symmetric and asymmetric encryption.", "One shared key vs key pair. Give uses: HTTPS uses both."),
    t("cs", 2, "What is SQL injection and how do you prevent it?", "Untrusted input in a query. Parameterised queries, least privilege, validation."),
    t("cs", 3, "How would you respond to a suspected phishing email?", "Do not click, report, check headers, block, tell users, learn from it."),
    t("cs", 4, "What is the CIA triad?", "Confidentiality, integrity, availability with one example each."),
    t("cs", 5, "What is the difference between a vulnerability, a threat and a risk?", "Weakness, who could use it, the impact times likelihood."),
  ],
  "Embedded / IoT Engineer": [
    t("io", 1, "What is the difference between a microcontroller and a microprocessor?", "Everything on one chip for a task vs a CPU needing external parts. Give examples (ESP32, Raspberry Pi)."),
    t("io", 2, "Explain I2C, SPI and UART.", "Speed, wires and when to use each. Mention addressing for I2C."),
    t("io", 3, "How do you reduce power use in a battery device?", "Deep sleep, wake on interrupt, lower clock, turn off sensors."),
    t("io", 4, "Why use MQTT for IoT?", "Light publish/subscribe, small messages, works on bad networks."),
    t("io", 5, "What is an interrupt and when would you use one?", "Event driven instead of polling. Mention keeping the handler short."),
  ],
  "Software Tester / QA": [
    t("qa", 1, "What is the difference between smoke, regression and acceptance testing?", "Quick basics vs old features still work vs the customer agrees."),
    t("qa", 2, "How do you write a good bug report?", "Title, steps, expected vs actual, environment, evidence."),
    t("qa", 3, "What would you automate first and what would you leave manual?", "Repetitive stable flows vs exploratory and one-offs."),
    t("qa", 4, "How would you test a login form?", "Valid, invalid, empty, limits, security, accessibility."),
    t("qa", 5, "What is a flaky test and how do you fix one?", "Passes sometimes. Remove timing assumptions, isolate data."),
  ],
};

/** All questions for a role, behavioural and technical mixed (technical first so practice starts with the role). */
export function questionsFor(role: string): InterviewQuestion[] {
  const tech = TECHNICAL[role] ?? [];
  const out: InterviewQuestion[] = [];
  for (let i = 0; i < Math.max(tech.length, BEHAVIORAL.length); i++) {
    if (tech[i]) out.push(tech[i]);
    if (BEHAVIORAL[i]) out.push(BEHAVIORAL[i]);
  }
  return out;
}

/** Next question to practise: the first one not done yet (or the first one again when everything is done). */
export function nextQuestion(all: InterviewQuestion[], doneIds: string[], skippedIds: string[] = []): InterviewQuestion | null {
  if (all.length === 0) return null;
  const done = new Set(doneIds);
  const skipped = new Set(skippedIds);
  return all.find((q) => !done.has(q.id) && !skipped.has(q.id)) ?? all.find((q) => !done.has(q.id)) ?? all[0];
}
