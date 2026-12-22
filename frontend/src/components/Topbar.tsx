import { Bell, CheckCheck, LogOut, Menu, Search, Settings, Trash2, UserRound, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAcademicData } from "../hooks/useAcademicData";
import { useAppContext } from "../context/AppContext";
import type { SearchResult } from "../types";
import InstallAppButton from "./InstallAppButton";

type TopbarProps = { sidebarCollapsed: boolean };

export default function Topbar({ sidebarCollapsed }: TopbarProps) {
  const { subjects, exams } = useAcademicData();
  const navigate = useNavigate();
  const {
    notifications, markNotificationRead, markAllNotificationsRead, clearNotifications,
    student, notes, studyMaterials, assignments, skills, projects, opportunities, goals,
    openSettings, logout,
  } = useAppContext();

  const [query, setQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const unread = notifications.filter((item) => !item.read).length;

  const results = useMemo<SearchResult[]>(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const items: SearchResult[] = [
      ...subjects.filter((s) => s.name.toLowerCase().includes(q)).map((s) => ({ id: s.id, name: s.name, type: "Subject", path: "/learn", detail: s.code })),
      ...notes.filter((n) => `${n.title} ${n.content}`.toLowerCase().includes(q)).map((n) => ({ id: n.id, name: n.title, type: "Note", path: "/learn", detail: n.subject })),
      ...studyMaterials.filter((m) => m.title.toLowerCase().includes(q)).map((m) => ({ id: m.id, name: m.title, type: "Material", path: "/learn", detail: m.type })),
      ...assignments.filter((a) => a.title.toLowerCase().includes(q)).map((a) => ({ id: a.id, name: a.title, type: "Assignment", path: "/learn", detail: a.deadline })),
      ...exams.filter((e) => e.subject.toLowerCase().includes(q)).map((e) => ({ id: e.id, name: `${e.subject} Exam`, type: "Exam", path: "/learn", detail: e.date })),
      ...skills.filter((s) => s.name.toLowerCase().includes(q)).map((s) => ({ id: s.id, name: s.name, type: "Skill", path: "/grow", detail: `${s.progress}%` })),
      ...projects.filter((p) => p.name.toLowerCase().includes(q)).map((p) => ({ id: p.id, name: p.name, type: "Project", path: "/grow", detail: p.status })),
      ...goals.filter((g) => g.title.toLowerCase().includes(q)).map((g) => ({ id: g.id, name: g.title, type: "Goal", path: "/grow", detail: g.category })),
      ...opportunities.filter((o) => `${o.title} ${o.organization}`.toLowerCase().includes(q)).map((o) => ({ id: o.id, name: o.title, type: "Opportunity", path: "/discover", detail: o.type })),
    ];
    return items.slice(0, 8);
  }, [query, subjects, notes, studyMaterials, assignments, exams, skills, projects, opportunities, goals]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setShowSearch(true);
      }
      if (event.key === "Escape") {
        setShowSearch(false);
        setShowNotifications(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <header className={`fixed right-0 top-0 z-30 h-[76px] border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-sm transition-all duration-300 ${sidebarCollapsed ? "left-[92px]" : "left-[300px]"}`}>
      <div className="flex h-full items-center justify-between px-4 sm:px-6">
        <button type="button" className="rounded-lg p-2 text-[var(--color-text-secondary)] md:hidden" aria-label="Open navigation"><Menu size={20} /></button>

        <div className="hidden w-full max-w-md md:block">
          <button type="button" onClick={() => setShowSearch(true)} className="flex h-10 w-full items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-soft)]/70 px-3 text-left text-sm text-[var(--color-text-muted)] transition hover:bg-[var(--color-surface)]">
            <Search size={17} /><span>Search Studify...</span><kbd className="ml-auto rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 text-[10px]">Ctrl K</kbd>
          </button>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={() => setShowSearch(true)} aria-label="Search" className="rounded-xl p-2.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)] md:hidden"><Search size={18} /></button>
          <InstallAppButton variant="icon" />

          <div className="relative">
            <button type="button" onClick={() => setShowNotifications((c) => !c)} aria-label="Notifications" className="relative rounded-xl p-2.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)]">
              <Bell size={18} />
              {unread > 0 && <span className="absolute right-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[9px] font-semibold text-[var(--color-surface)]">{unread}</span>}
            </button>
            {showNotifications && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-xl">
                <div className="flex items-center justify-between px-2 py-2">
                  <p className="text-sm font-semibold text-[var(--color-text)]">Notifications</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={markAllNotificationsRead} className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)]"><CheckCheck size={14} />Read all</button>
                    <button type="button" onClick={clearNotifications} aria-label="Clear notifications" className="text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]"><Trash2 size={14} /></button>
                  </div>
                </div>
                {notifications.length ? notifications.map((item) => (
                  <button key={item.id} type="button" onClick={() => { markNotificationRead(item.id); if (item.link) navigate(item.link); setShowNotifications(false); }}
                    className={`w-full rounded-xl px-3 py-3 text-left transition hover:bg-[var(--color-surface-soft)] ${item.read ? "" : "bg-[var(--color-primary-soft)]/60"}`}>
                    <p className="text-xs font-semibold text-[var(--color-text)]">{item.title}</p>
                    <p className="mt-1 text-xs leading-4 text-[var(--color-text-secondary)]">{item.detail}</p>
                    <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">{item.timestamp}</p>
                  </button>
                )) : <p className="p-4 text-center text-xs text-[var(--color-text-secondary)]">No notifications</p>}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowUserMenu((c) => !c)}
              className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-[var(--color-surface-soft)] transition"
              aria-label="User menu"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-sm font-semibold text-[var(--color-primary)]">
                {student.name ? student.name[0] : "S"}
              </div>
              <div className="hidden text-left lg:block">
                <p className="text-sm font-semibold text-[var(--color-text)]">{student.name}</p>
                <p className="text-[11px] text-[var(--color-text-muted)]">Semester {student.semester}</p>
              </div>
            </button>

            {showUserMenu && (
              <div
                className="absolute right-0 top-12 w-52 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-xl z-50"
                onMouseLeave={() => setShowUserMenu(false)}
              >
                <div className="border-b border-[var(--color-border-soft)] px-3 py-2.5">
                  <p className="text-xs font-semibold text-[var(--color-text)]">{student.name}</p>
                  <p className="truncate text-[11px] text-[var(--color-text-muted)]">{student.email}</p>
                </div>
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => { setShowUserMenu(false); navigate("/profile"); }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-soft)]"
                  >
                    <UserRound size={15} className="text-[var(--color-text-muted)]" />
                    Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowUserMenu(false); openSettings(); }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-soft)]"
                  >
                    <Settings size={15} className="text-[var(--color-text-muted)]" />
                    Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      logout();
                      navigate("/login");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)]"
                  >
                    <LogOut size={15} />
                    Log out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {showSearch && (
        <div className="fixed inset-0 z-50 bg-black/20 p-4" onMouseDown={() => setShowSearch(false)}>
          <div className="mx-auto mt-20 w-full max-w-xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-[var(--color-border-soft)] px-2 pb-3">
              <Search size={18} className="text-[var(--color-text-muted)]" />
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search subjects, notes, materials, skills, opportunities..." className="w-full outline-none" aria-label="Global search" />
              <button type="button" onClick={() => setShowSearch(false)} aria-label="Close search"><X size={18} className="text-[var(--color-text-muted)]" /></button>
            </div>
            <div className="pt-2">
              {results.length ? results.map((result) => (
                <button key={`${result.type}-${result.id}`} type="button" onClick={() => { navigate(result.path); setShowSearch(false); setQuery(""); }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left hover:bg-[var(--color-surface-soft)]">
                  <div><span className="text-sm font-medium text-[var(--color-text)]">{result.name}</span>{result.detail && <p className="text-xs text-[var(--color-text-muted)]">{result.detail}</p>}</div>
                  <span className="text-xs text-[var(--color-text-muted)]">{result.type}</span>
                </button>
              )) : query ? <p className="p-4 text-center text-sm text-[var(--color-text-secondary)]">No results found</p> : <p className="p-4 text-center text-sm text-[var(--color-text-secondary)]">Type to search across Studify</p>}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
