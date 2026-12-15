import { Outlet, useLocation } from "react-router-dom";
import PublicNavbar from "../components/public/PublicNavbar";
import PublicFooter from "../components/public/PublicFooter";

export default function PublicLayout() {
  const { pathname } = useLocation();
  const page = pathname === "/" ? "home" : pathname.slice(1);

  return (
    <div className={`relative min-h-screen flex flex-col bg-transparent text-[var(--color-text)] transition-colors duration-200 ${page === "home" ? "" : "crystal"}`} data-page={page}>
      {page !== "home" && <div className="crystal-aurora" aria-hidden="true" />}
      <PublicNavbar />
      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1">
        <Outlet />
      </main>
      <div className="relative z-10">
        <PublicFooter />
      </div>
    </div>
  );
}
