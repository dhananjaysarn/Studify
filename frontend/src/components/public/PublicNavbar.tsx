import { ArrowRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import { useEffect } from "react";
import InstallAppButton from "../InstallAppButton";

export default function PublicNavbar() {
  const location = useLocation();
  const { isAuthenticated } = useAppContext();

  // Scroll to anchor sections after navigation (e.g. Features link from /about)
  useEffect(() => {
    if (location.hash) {
      const scrollToHash = () => {
        const element = document.getElementById(location.hash.substring(1));
        if (element) {
          element.scrollIntoView({ behavior: "smooth" });
        }
      };
      scrollToHash();
      const timer = setTimeout(scrollToHash, 100);
      return () => clearTimeout(timer);
    }
  }, [location.hash]);

  const navLinks = [
    { label: "Home", path: "/" },
    { label: "About", path: "/about" },
    { label: "Features", path: "/#features" },
    { label: "Reviews", path: "/reviews" },
    { label: "Guide", path: "/guide" },
    { label: "Contact", path: "/contact" },
  ];

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/" && !location.hash;
    if (path.startsWith("/#")) return location.pathname === "/" && location.hash === path.substring(1);
    return location.pathname === path;
  };

  return (
    <header className={`public-header relative z-40 w-full p-0 ${location.pathname === "/" ? "home-theme-nav" : ""}`}>
      <div className="public-header-shell flex h-14 w-full items-center gap-2 px-2.5 sm:h-16 sm:gap-6 sm:px-5 lg:px-8">
        {/* Brand Logo */}
        <Link
          to="/"
          className="public-header-brand flex shrink-0 items-center gap-2 rounded-xl p-1 transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] sm:gap-2.5"
          aria-label="Studify Home"
        >
          <img
            src={`${import.meta.env.BASE_URL}studify-logo.svg`}
            alt=""
            width={360}
            height={80}
            className="public-header-logo h-auto w-[6.4rem] min-[420px]:w-[7.5rem] sm:w-[10rem]"
          />
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Public Main Navigation"
          className="public-header-nav flex min-w-0 flex-1 items-center justify-start gap-0.5 overflow-x-auto sm:justify-center rounded-full p-1 sm:gap-2"
        >
          {navLinks.map((link) => {
            const active = isActive(link.path);
            const isAnchor = link.path.startsWith("/#");

            if (isAnchor) {
              return (
                <Link
                  key={link.label}
                  to={link.path}
                  className={`public-header-link whitespace-nowrap rounded-full px-1.5 py-2 text-[10px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] sm:px-3 sm:text-sm lg:px-3.5 ${
                    active
                      ? "public-header-link-active font-semibold"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            }

            return (
              <Link
                key={link.label}
                to={link.path}
                className={`public-header-link whitespace-nowrap rounded-full px-1.5 py-2 text-[10px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] sm:px-3 sm:text-sm lg:px-3.5 ${
                  active
                    ? "public-header-link-active font-semibold"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Account access stays available across desktop and mobile screens */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <InstallAppButton />
          {isAuthenticated ? (
            window.location.pathname !== "/" && <Link
              to="/dashboard"
              className="public-header-account whitespace-nowrap rounded-lg border border-[var(--color-border)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--color-text)] transition hover:border-[var(--color-primary)] sm:px-4 sm:py-2 sm:text-sm"
            >
              <span className="sm:hidden">OS</span>
              <span className="hidden sm:inline">Go to Workspace</span>
              <ArrowRight className="ml-1 inline" size={13} />
            </Link>
          ) : (
            <Link
              to="/login"
              className="public-header-account public-header-login group inline-flex items-center whitespace-nowrap px-2.5 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              Log in
              <ArrowRight size={14} className="ml-1.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
