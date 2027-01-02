import { Link } from "react-router-dom";

type Section = { h: string; items: string[]; to?: string };

const GUIDE: Section[] = [
  { h: "Your first 10 minutes", to: "/profile", items: ["Open Profile and set your course, semester and target role. Jobs and AI plans use these.", "Open Learn, tap “Set up my semester” and add one subject.", "In Learn → Notes, write one short note.", "On Dashboard, add your next exam or fee date."] },
  { h: "Dashboard: start every day here", to: "/dashboard/overview", items: ["The big buttons jump to notes, papers, timetable, tools, jobs and AI.", "Today’s plan shows what to do now. Fees and due dates shows days left.", "Tap “Add to calendar” on a due date so your phone reminds you, even when Studify is closed.", "“More” holds progress, wellbeing and your schedule."] },
  { h: "Learn: study and exams", to: "/learn", items: ["Notes: keep your own notes. Materials and Documents: keep files in one place.", "Exam Papers: practise old papers. Timetable and Results: classes and marks.", "Tools → Notes maker: type subject and topic, then pick detailed notes, important questions, revision or quiz.", "Tools → CGPA calculator: add each semester’s SGPA or percentage."] },
  { h: "AI Brain: ask well, get better answers", to: "/ai-brain", items: ["Say your subject, semester and what you want. Example: “Diploma DBMS, explain 3NF with an example for 6 marks.”", "Then ask “ask me 5 questions on this” to test yourself.", "AI can be wrong. Check marks, dates, formulas and rules with your textbook or college."] },
  { h: "Grow and Discover", to: "/grow", items: ["Grow: openings, internships, in-demand skills and courses for your goal.", "Discover: hackathons, open-source tasks, trending projects, news and a directory with scholarships and schemes.", "Confirm last dates and eligibility on the original website."] },
  { h: "Build: make proof of your skills", to: "/build", items: ["Create a project, break it into small tasks and work with teammates.", "Import a public GitHub project by pasting its link.", "Finish two small projects before starting a big one."] },
  { h: "Career: from study to job", to: "/career", items: ["Start here shows your next step.", "Build your resume, then practise interview questions aloud.", "Apply only through official portals or the company’s site. Never pay for an offer."] },
  { h: "Connect", to: "/connect", items: ["Study with classmates in groups and use the focus timer.", "Share notes, not passwords or ID numbers. Report anything that makes you uncomfortable."] },
  { h: "A simple weekly routine", items: ["Daily (30 min): check Dashboard, revise one note, ask AI one doubt.", "Twice a week: solve part of an old paper.", "Weekend: one project task, one application or one interview practice."] },
  { h: "If something fails", to: "/contact", items: ["Check your internet, refresh, and try again after a minute.", "The first load after a quiet period can be slow while the server wakes.", "Still stuck? Contact support with a screenshot and the time it happened."] },
];

const PRIVACY: Section[] = [
  { h: "What we store", items: ["Your account details (name, email, sign-in method).", "What you add: profile, subjects, notes, files, marks, attendance, due dates, projects, messages and AI chats.", "Basic technical logs, used to fix errors and stop abuse. Some settings stay in your browser."] },
  { h: "Who processes it", items: ["Hosting, sign-in and database providers, including Vercel, Render, Supabase and MongoDB.", "AI questions and attached content are sent to third-party AI providers to get an answer. Do not type passwords, ID numbers or other private details.", "Contact form messages are emailed to the site owner through FormSubmit.", "Links and live feeds open other websites, which have their own rules."] },
  { h: "Your choices", items: ["You can edit your content and delete your account from Profile.", "Backups and logs may keep copies for a limited time.", "Questions about your data: use the Contact page."] },
];

const TERMS: Section[] = [
  { h: "Using Studify", items: ["Studify is a student project that helps with study and career planning.", "Keep your password safe. You are responsible for your account.", "Do not upload illegal, harmful or copied content you have no right to share. Do not harass others or try to break the service."] },
  { h: "No guarantees", items: ["AI answers, calculators, job listings and reminders can be wrong or late. Check official sources.", "The service can be unavailable or change. Keep your own copy of important files."] },
  { h: "Accounts", items: ["We may limit or remove accounts that break these terms.", "You keep ownership of what you create."] },
];

const FAQ: Section[] = [
  { h: "Is Studify free?", items: ["Yes, you can create an account and use it without paying. Never pay anyone who claims to sell Studify access."] },
  { h: "Who is it for?", items: ["Diploma and degree students who want help with study, exams, projects and placements."] },
  { h: "Can I trust the AI answers?", items: ["Use them to understand a topic, then check facts, formulas and dates with your textbook or teacher."] },
  { h: "The first load is slow. Why?", items: ["The server can sleep when nobody is using it. Wait up to a minute and try again."] },
  { h: "Forgot your password?", items: ["Use “Forgot password” on the login page and follow the email."], to: "/forgot-password" },
  { h: "How do I protect my account?", items: ["Use a strong password and turn on two-step verification in Profile."], to: "/profile" },
  { h: "How do I delete my account?", items: ["Open Profile, then Security and account, and choose delete."], to: "/profile" },
  { h: "Something is broken. What now?", items: ["Send us the page name, what you tapped and a screenshot."], to: "/contact" },
];

const LEGAL: Section[] = [
  { h: "Disclaimer", items: ["Studify is a student project, not a college, exam board, recruiter or government service.", "AI answers, calculators, listings and reminders can be wrong or out of date."] },
  { h: "Jobs, scholarships and other sites", items: ["Listings come from other websites. We do not guarantee them and are not their agent.", "Check every offer on the official website and never pay for a job or internship."] },
  { h: "Your content and copyright", items: ["Upload only material you have the right to share. You keep ownership of your work.", "To report content that belongs to you, use the Contact page with a link and details."] },
  { h: "Related policies", items: ["Read the Privacy Policy for your data and the Terms of Use for the rules."], to: "/privacy" },
];

const HELP: Section[] = [
  { h: "Learn how to use Studify", items: ["Follow the step-by-step guide."], to: "/guide" },
  { h: "Common questions", items: ["Quick answers about accounts, AI and loading."], to: "/faq" },
  { h: "Login problems", items: ["Reset your password with “Forgot password” on the login page."], to: "/login" },
  { h: "Contact us", items: ["Send the page name, what you tapped and a screenshot."], to: "/contact" },
];

const COOKIES: Section[] = [
  { h: "What your browser stores", items: ["Your sign-in session, so you stay logged in.", "Your choices, such as theme and AI answer style, and some study data for offline or slow moments."] },
  { h: "Tracking", items: ["Studify does not add advertising or analytics cookies.", "Sign-in providers and websites you open from Studify have their own cookie rules."] },
  { h: "Your control", items: ["Clear site data in your browser settings. You will be signed out and choices saved only on that device are removed."] },
];

const COPYRIGHT: Section[] = [
  { h: "Your work", items: ["You keep ownership of the notes, files and projects you create."] },
  { h: "Other people's work", items: ["Upload only material you made or have permission to share, including books and question papers.", "Names and listings from other websites belong to their owners."] },
  { h: "Report a problem", items: ["If your content appears without permission, send the page link and proof of ownership."], to: "/contact" },
];

const ACCESS: Section[] = [
  { h: "Our aim", items: ["Studify should work with a keyboard, a phone and common screen readers. We have not had a formal accessibility audit."] },
  { h: "What helps", items: ["Use your browser's zoom for larger text.", "Choose Easy English in the AI chat for simpler answers."] },
  { h: "Tell us about a barrier", items: ["Send the page, your device and what you could not do."], to: "/contact" },
];

const DELETION: Section[] = [
  { h: "Delete it yourself", items: ["Sign in, open Profile, open Security and account, then choose delete account."], to: "/profile" },
  { h: "If you cannot sign in", items: ["Email dhananjaysarnaik12@gmail.com from your account's email address and ask for deletion."] },
  { h: "What may remain", items: ["Backups and technical logs can keep copies for a limited time. Messages you sent to other students may stay in their chats."] },
];

const GRIEVANCE: Section[] = [
  { h: "How to complain", items: ["Email dhananjaysarnaik12@gmail.com with the subject “Grievance”.", "Include your account email, what happened, the date and a screenshot. Never send your password."] },
  { h: "What happens next", items: ["We read the complaint, may ask for details, and reply with what we can do."] },
  { h: "Urgent safety problems", items: ["If someone is in danger, contact local emergency services first (112 in India)."] },
];

const SITEMAP: Section[] = [
  ["Home", "/"], ["About us", "/about"], ["Reviews", "/reviews"], ["Contact us", "/contact"], ["Help and support", "/help"], ["How to use", "/guide"], ["Questions and answers", "/faq"],
  ["Log in", "/login"], ["Create account", "/register"], ["Privacy Policy", "/privacy"], ["Terms of Use", "/terms"], ["Disclaimer", "/legal"], ["Cookie Policy", "/cookies"],
  ["Copyright Policy", "/copyright"], ["Accessibility", "/accessibility"], ["Data deletion", "/data-deletion"], ["Grievance redressal", "/grievance"],
].map(([h, to]) => ({ h, items: [`The ${h.toLowerCase()} page.`], to }));

function Page({ title, intro, sections }: { title: string; intro: string; sections: Section[] }) {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-8">
      <h1 className="text-3xl font-semibold text-[var(--color-text)]">{title}</h1>
      <p className="text-sm text-[var(--color-text-secondary)]">{intro}</p>
      {sections.map((s, i) => (
        <details key={s.h} open={i === 0} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          <summary className="cursor-pointer text-base font-semibold">{s.h}</summary>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6">{s.items.map((x) => <li key={x}>{x}</li>)}</ul>
          {s.to && <Link to={s.to} className="mt-3 inline-block py-1 text-sm font-semibold text-[var(--color-primary)]">Open →</Link>}
        </details>
      ))}
    </div>
  );
}

export const Guide = () => <Page title="How to use Studify" intro="A step-by-step guide. Tap a heading to open it." sections={GUIDE} />;
export const Privacy = () => <Page title="Privacy Policy" intro="In plain words. Last updated 23 December 2026." sections={PRIVACY} />;
export const Terms = () => <Page title="Terms of Use" intro="In plain words. Last updated 23 December 2026." sections={TERMS} />;
export const Faq = () => <Page title="Questions and answers" intro="Quick answers for students. Tap a question." sections={FAQ} />;
export const Legal = () => <Page title="Legal" intro="Important information about using Studify." sections={LEGAL} />;
export const Help = () => <Page title="Help and support" intro="Where to get help." sections={HELP} />;
export const Cookies = () => <Page title="Cookie Policy" intro="What is kept in your browser." sections={COOKIES} />;
export const Copyright = () => <Page title="Copyright Policy" intro="Rules for content." sections={COPYRIGHT} />;
export const Accessibility = () => <Page title="Accessibility Statement" intro="Using Studify with different needs." sections={ACCESS} />;
export const DataDeletion = () => <Page title="Data Deletion" intro="How to remove your data." sections={DELETION} />;
export const Grievance = () => <Page title="Grievance Redressal" intro="How to file a complaint." sections={GRIEVANCE} />;
export const SiteMap = () => <Page title="Sitemap" intro="All public pages. Tap a name, then Open." sections={SITEMAP} />;
