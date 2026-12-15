import {
  BookOpen,
  Hammer,
  Sparkles,
  Users,
  BriefcaseBusiness,
  Compass,
  LogOut,
  Settings,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import Modal from "./Modal";
import { Button } from "./ui";
import CarouselStack, { type ModuleCard } from "./ui/carousel-stack";
import { useAppContext } from "../context/AppContext";

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

const modules: ModuleCard[] = [
  { name: "AI Brain", path: "/ai-brain", icon: Sparkles, color: "#10b981", colorSoft: "#d1fae5", colorDark: "#059669" },
  { name: "Learn", path: "/learn", icon: BookOpen, color: "#3b82f6", colorSoft: "#dbeafe", colorDark: "#2563eb" },
  { name: "Grow", path: "/grow", icon: TrendingUp, color: "#f59e0b", colorSoft: "#fef3c7", colorDark: "#d97706" },
  { name: "Build", path: "/build", icon: Hammer, color: "#8b5cf6", colorSoft: "#ede9fe", colorDark: "#7c3aed" },
  { name: "Connect", path: "/connect", icon: Users, color: "#ec4899", colorSoft: "#fce7f3", colorDark: "#db2777" },
  { name: "Discover", path: "/discover", icon: Compass, color: "#06b6d4", colorSoft: "#cffafe", colorDark: "#0891b2" },
  { name: "Career", path: "/career", icon: BriefcaseBusiness, color: "#6366f1", colorSoft: "#e0e7ff", colorDark: "#4f46e5" },
];

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { openSettings, logout, student } = useAppContext();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  function handleLogout() {
    setLogoutModalOpen(false);
    logout();
    navigate("/login");
  }

  return (
    <>
      <aside className={`fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-all duration-300 ${collapsed ? "w-[92px]" : "w-[300px]"}`}>
        <div className={`flex h-[76px] shrink-0 items-center border-b border-[var(--color-border-soft)] ${collapsed ? "justify-center px-3" : "justify-between px-5"}`}>
          <NavLink to="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-sm font-bold text-[var(--color-surface)] shadow-sm">S</div>
            {!collapsed && <div><p className="text-[15px] font-bold tracking-tight text-[var(--color-text)]">STUDIFY</p><p className="text-[10px] font-medium tracking-[0.16em] text-[var(--color-text-muted)]">STUDENT OS</p></div>}
          </NavLink>
          {!collapsed && <button type="button" onClick={onToggle} className="rounded-lg px-2 py-1 text-xs font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)]">Hide</button>}
        </div>

        <div className={`shrink-0 border-b border-[var(--color-border-soft)] p-3 ${collapsed ? "space-y-2" : ""}`}>
          <NavLink to="/profile" title={collapsed ? "Profile" : undefined} className={`flex items-center rounded-2xl p-2.5 transition hover:bg-[var(--color-surface-soft)] ${collapsed ? "justify-center" : "gap-3"}`}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] font-semibold text-[var(--color-primary)]">{student.name ? student.name[0] : "S"}</div>
            {!collapsed && <div className="min-w-0"><p className="truncate text-xs font-semibold text-[var(--color-text)]">{student.name || "Student profile"}</p><p className="truncate text-[11px] text-[var(--color-text-muted)]">{student.course || "Complete your profile"}</p></div>}
          </NavLink>
          <button type="button" onClick={openSettings} title={collapsed ? "Settings" : undefined} className={`mt-1 flex w-full items-center rounded-2xl p-2.5 text-sm font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)] ${collapsed ? "justify-center" : "gap-3"}`}>
            <Settings size={17} strokeWidth={1.8} />
            {!collapsed && <span>Settings</span>}
          </button>
        </div>

        {!collapsed && <div className="px-5 pt-5"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--color-text-muted)]">Your modules</p><p className="mt-1 text-xs leading-5 text-[var(--color-text-muted)]">Drag the stack or choose a workspace.</p></div>}
        <nav aria-label="Student modules" className="flex-1">
          <CarouselStack items={modules} activePath={location.pathname} onSelect={navigate} collapsed={collapsed} />
        </nav>

        <div className={`shrink-0 border-t border-[var(--color-border-soft)] p-3 ${collapsed ? "flex justify-center" : ""}`}>
          <button type="button" onClick={() => setLogoutModalOpen(true)} title={collapsed ? "Logout" : undefined} className={`flex items-center rounded-2xl p-2.5 text-sm font-medium text-[var(--color-text-secondary)] transition hover:bg-[var(--color-danger-soft)] hover:text-[var(--color-danger)] ${collapsed ? "justify-center" : "w-full gap-3"}`}>
            <LogOut size={17} strokeWidth={1.8} />
            {!collapsed && <span>Logout</span>}
          </button>
          {collapsed && <button type="button" onClick={onToggle} title="Expand sidebar" className="ml-1 rounded-xl p-2.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)]">›</button>}
        </div>
      </aside>

      <Modal open={logoutModalOpen} onClose={() => setLogoutModalOpen(false)} title="Log out of Studify">
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-text-secondary)]">Are you sure you want to log out? You will need to sign in again to continue.</p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setLogoutModalOpen(false)}>Cancel</Button>
            <Button onClick={handleLogout} className="bg-[var(--color-danger)] text-[var(--color-surface)] hover:bg-[var(--color-danger)]">Log out</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
