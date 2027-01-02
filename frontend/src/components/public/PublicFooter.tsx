import { Link } from "react-router-dom";

const GROUPS = [
  { title: "Study", links: [["AI Brain", "/learn/ai"], ["Learn", "/learn"], ["Skills & Growth", "/grow"]] },
  { title: "Career", links: [["Career Center", "/career"], ["Opportunities", "/discover"], ["Build projects", "/build"]] },
  { title: "Studify", links: [["Home page", "/"], ["How to use", "/guide"], ["About us", "/about"], ["Contact support", "/contact"], ["Student reviews", "/reviews"], ["Q&A", "/faq"], ["Help", "/help"]] },
] as const;

export default function PublicFooter() {
  return (
    <footer className="w-full bg-[#2b211c] px-5 py-8 text-[#f3e9df] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
          <div className="col-span-2">
            <p className="text-xl font-bold text-white">Studify</p>
            <p className="mt-1 max-w-xs text-sm text-[#d8c7b8]">Study, build skills and prepare for your career in one place.</p>
          </div>
          {GROUPS.map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <h2 className="text-sm font-semibold text-white">{g.title}</h2>
              <ul className="mt-2">
                {g.links.map(([label, to]) => (
                  <li key={to}><Link to={to} className="inline-block py-1.5 text-sm text-[#d8c7b8] hover:text-white">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <nav aria-label="Policies" className="mt-6 flex flex-wrap gap-x-4 border-t border-white/15 pt-3">
          {[["Privacy", "/privacy"], ["Terms", "/terms"], ["Disclaimer", "/legal"], ["Cookies", "/cookies"], ["Copyright", "/copyright"], ["Accessibility", "/accessibility"], ["Data deletion", "/data-deletion"], ["Grievance", "/grievance"], ["Sitemap", "/sitemap"]].map(([label, to]) => (
            <Link key={to} to={to} className="py-1.5 text-xs text-[#d8c7b8] hover:text-white">{label}</Link>
          ))}
        </nav>
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs text-[#d8c7b8]">
          <p>© {new Date().getFullYear()} Studify</p>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="py-2 hover:text-white">Back to top ↑</button>
        </div>
      </div>
    </footer>
  );
}
