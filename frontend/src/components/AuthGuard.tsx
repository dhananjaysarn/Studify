import { Navigate, Outlet } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import StudentBackground from "./StudentBackground";

/**
 * ProtectedRoute requires the user to be authenticated.
 * If not authenticated, redirects to /login.
 */
export function ProtectedRoute() {
  const { isAuthenticated } = useAppContext();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // The live student background belongs to signed-in pages only; start pages (home, about, login...) stay clean.
  return <><StudentBackground /><div className="crystal relative z-10"><Outlet /></div></>;
}

/**
 * GuestRoute prevents authenticated users from viewing /login or /register.
 * If authenticated, redirects to /dashboard.
 */
export function GuestRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAppContext();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
