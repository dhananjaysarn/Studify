import { Link, useLocation } from "react-router-dom";

export default function PublicFooter() {
  const currentYear = new Date().getFullYear();
  const isHome = useLocation().pathname === "/";
  const footerLinkClass =
    "text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]";

  return (
    <footer className={isHome ? "home-theme-footer" : ""}>
      <div className="w-full">
        <div className="home-footer-panel overflow-hidden px-4 py-4 sm:px-8 sm:py-6 lg:px-10 lg:py-7">
          <div className="home-footer-divider grid grid-cols-3 gap-x-3 gap-y-5 py-5 sm:gap-x-6">
            <nav aria-label="Explore Studify">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.2em] text-white">Explore</h3>
              <ul className="mt-2.5 space-y-1.5">
                <li><Link to="/learn/ai" className={footerLinkClass}>AI Brain</Link></li>
                <li><Link to="/grow" className={footerLinkClass}>Skills & Growth</Link></li>
                <li><Link to="/career" className={footerLinkClass}>Career Center</Link></li>
              </ul>
            </nav>
            <nav aria-label="Discover">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.2em] text-white">Discover</h3>
              <ul className="mt-2.5 space-y-1.5">
                <li><Link to="/discover" className={footerLinkClass}>Opportunities</Link></li>
                <li><Link to="/#features" className={footerLinkClass}>Features & Workflow</Link></li>
                <li><Link to="/reviews" className={footerLinkClass}>Student Reviews</Link></li>
              </ul>
            </nav>
            <nav aria-label="Studify">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.2em] text-white">Studify</h3>
              <ul className="mt-2.5 space-y-1.5">
                <li><Link to="/about" className={footerLinkClass}>About us</Link></li>
                <li><Link to="/contact" className={footerLinkClass}>Contact support</Link></li>
              </ul>
            </nav>
          </div>

          <div className="home-footer-divider pt-2.5 text-[10px] text-orange-100/75">
            <p>© {currentYear} Studify.</p>
          </div>

          <div className="home-footer-wordmark mt-4" aria-hidden="true">
            STUDIFY
          </div>
        </div>
      </div>
    </footer>
  );
}
