import AppChrome from "../components/AppChrome";
import { ArrowLeft, LayoutGrid, LogOut, Settings } from "lucide-react";
import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import Modal from "../components/Modal";
import PublicFooter from "../components/public/PublicFooter";
import { Button } from "../components/ui";
import { useAppContext } from "../context/AppContext";

const moduleNames: Record<string, string> = {
  "/dashboard/overview": "Dashboard overview",
  "/learn": "Learn",
  "/ai-brain": "AI Brain",
  "/build": "Build",
  "/connect": "Connect",
  "/grow": "Grow",
  "/career": "Career",
  "/profile": "Profile",
};

const pageAccents: Record<string, string> = {
  "/dashboard/overview": "dashboard",
  "/learn": "learn",
  "/ai-brain": "ai-mentor",
  "/build": "grow",
  "/connect": "learn",
  "/grow": "grow",
  "/career": "career",
  "/profile": "profile",
};

export default function ModuleLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { student, isSettingsOpen, openSettings, closeSettings, settings, updateSettings, showToast, logout } = useAppContext();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const title = moduleNames[location.pathname] ?? "Studify workspace";

  function handleLogout() {
    setLogoutModalOpen(false);
    logout();
    navigate("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-transparent" data-page={pageAccents[location.pathname] ?? "workspace"}>
      <AppChrome />
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]/90 backdrop-blur-sm">
        <div className="mx-auto flex h-[76px] w-full max-w-[1600px] items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-sm font-bold text-[var(--color-surface)] shadow-sm">S</span>
            <span><span className="block text-[15px] font-bold tracking-tight text-[var(--color-text)]">STUDIFY</span><span className="block text-[10px] font-medium tracking-[0.16em] text-[var(--color-text-muted)]">STUDENT OS</span></span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link to="/guide" className="flex h-10 items-center rounded-xl border border-[var(--color-border)] px-2.5 text-xs font-semibold text-[var(--color-text-muted)]">Guide</Link>
            <span className="hidden text-sm font-medium text-[var(--color-text-secondary)] sm:block">{title}</span>
            <Link to="/dashboard" aria-label="Back to modules" className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"><LayoutGrid size={16} /> <span className="hidden sm:inline">Modules</span></Link>
            <Link to="/profile" aria-label="Open profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-sm font-semibold text-[var(--color-primary)]">{student.name ? student.name[0] : "S"}</Link>
            <button type="button" onClick={openSettings} aria-label="Open settings" title="Settings" className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] text-[var(--color-text-secondary)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"><Settings size={16} /></button>
            <button type="button" onClick={() => setLogoutModalOpen(true)} aria-label="Log out" title="Log out" className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] text-[var(--color-text-secondary)] transition hover:border-[var(--color-danger)] hover:text-[var(--color-danger)]"><LogOut size={16} /></button>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1600px] flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
        <div className="mb-5 sm:hidden"><Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-primary)]"><ArrowLeft size={14} /> All modules</Link></div>
        <Outlet />
      </main>

      <Modal open={isSettingsOpen} onClose={closeSettings} title="Settings & Preferences">
        <div className="space-y-4">
          <p className="text-xs text-[var(--color-text-secondary)]">Manage appearance, notifications, accessibility, and privacy.</p>
          <div className="space-y-3 rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-soft)]/50 p-4">
            <label className="flex items-center justify-between text-sm text-[var(--color-text)]"><span>Push Notifications</span><input type="checkbox" checked={settings.notifications} onChange={(event) => updateSettings({ notifications: event.target.checked })} className="h-4 w-4 rounded accent-[var(--color-primary)]" /></label>
            <label className="flex items-center justify-between text-sm text-[var(--color-text)]"><span>Weekly Email Digest</span><input type="checkbox" checked={settings.emailDigest} onChange={(event) => updateSettings({ emailDigest: event.target.checked })} className="h-4 w-4 rounded accent-[var(--color-primary)]" /></label>
            <label className="flex items-center justify-between text-sm text-[var(--color-text)]"><span>Reduced Motion</span><input type="checkbox" checked={settings.reducedMotion} onChange={(event) => updateSettings({ reducedMotion: event.target.checked })} className="h-4 w-4 rounded accent-[var(--color-primary)]" /></label>
            <label className="flex items-center justify-between text-sm text-[var(--color-text)]"><span>Privacy Mode</span><input type="checkbox" checked={settings.privacyMode} onChange={(event) => updateSettings({ privacyMode: event.target.checked })} className="h-4 w-4 rounded accent-[var(--color-primary)]" /></label>
          </div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="secondary" onClick={closeSettings}>Close</Button><Button onClick={() => { showToast("Settings updated"); closeSettings(); }}>Save Changes</Button></div>
        </div>
      </Modal>

      <Modal open={logoutModalOpen} onClose={() => setLogoutModalOpen(false)} title="Log out of Studify">
        <div className="space-y-4"><p className="text-sm text-[var(--color-text-secondary)]">Are you sure you want to log out? You will need to sign in again to continue.</p><div className="flex justify-end gap-2 pt-2"><Button variant="secondary" onClick={() => setLogoutModalOpen(false)}>Cancel</Button><Button onClick={handleLogout} className="bg-[var(--color-danger)] text-[var(--color-surface)] hover:bg-[var(--color-danger)]">Log out</Button></div></div>
      </Modal>
      <PublicFooter />
    </div>
  );
}
