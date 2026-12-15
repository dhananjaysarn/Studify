import AppChrome from "../components/AppChrome";
import { useState } from "react";
import { motion } from "motion/react";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import Modal from "../components/Modal";
import { Button } from "../components/ui";
import { useAppContext } from "../context/AppContext";

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();
  const { isSettingsOpen, closeSettings, settings, updateSettings, showToast } = useAppContext();
  const isModuleLauncher = location.pathname === "/dashboard";

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <AppChrome />
      {!isModuleLauncher && <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((current) => !current)} />}

      {/* Topbar */}
      {!isModuleLauncher && <Topbar sidebarCollapsed={sidebarCollapsed} />}

      {/* Main Content */}
      <main id="main-content" tabIndex={-1}
        className={`min-h-screen transition-all duration-300 ${isModuleLauncher ? "" : `pt-[76px] ${sidebarCollapsed ? "ml-[92px]" : "ml-[300px]"}`}`}
      >
        <div className={isModuleLauncher ? "w-full" : "mx-auto w-full max-w-[1600px] p-6 lg:p-8"}>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </div>
      </main>

      {/* Global Settings Modal */}
      <Modal open={isSettingsOpen} onClose={closeSettings} title="Settings & Preferences">
        <div className="space-y-4">
          <p className="text-xs text-[var(--color-text-secondary)]">Manage appearance, notifications, accessibility, and privacy.</p>

          <div className="space-y-3 rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-soft)]/50 p-4">
            <label className="flex items-center justify-between text-sm font-medium text-[var(--color-text)]">
              <span>Theme Appearance</span>
              <span className="text-xs font-medium text-[var(--color-text-muted)]">Night</span>
            </label>

            <label className="flex items-center justify-between text-sm text-[var(--color-text)]">
              <div>
                <p className="font-medium">Push Notifications</p>
                <p className="text-xs text-[var(--color-text-muted)]">Assignment deadlines, exam alerts, match notifications</p>
              </div>
              <input
                type="checkbox"
                checked={settings.notifications}
                onChange={(e) => updateSettings({ notifications: e.target.checked })}
                className="h-4 w-4 rounded accent-[var(--color-primary)]"
              />
            </label>

            <label className="flex items-center justify-between text-sm text-[var(--color-text)]">
              <div>
                <p className="font-medium">Weekly Email Digest</p>
                <p className="text-xs text-[var(--color-text-muted)]">Summary of academic and career roadmap progress</p>
              </div>
              <input
                type="checkbox"
                checked={settings.emailDigest}
                onChange={(e) => updateSettings({ emailDigest: e.target.checked })}
                className="h-4 w-4 rounded accent-[var(--color-primary)]"
              />
            </label>

            <label className="flex items-center justify-between text-sm text-[var(--color-text)]">
              <div>
                <p className="font-medium">Reduced Motion</p>
                <p className="text-xs text-[var(--color-text-muted)]">Minimize animations and transition effects</p>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
                className="h-4 w-4 rounded accent-[var(--color-primary)]"
              />
            </label>

            <label className="flex items-center justify-between text-sm text-[var(--color-text)]">
              <div>
                <p className="font-medium">Privacy Mode</p>
                <p className="text-xs text-[var(--color-text-muted)]">Keep profile and test scores local to this device</p>
              </div>
              <input
                type="checkbox"
                checked={settings.privacyMode}
                onChange={(e) => updateSettings({ privacyMode: e.target.checked })}
                className="h-4 w-4 rounded accent-[var(--color-primary)]"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={closeSettings}>Close</Button>
            <Button onClick={() => { showToast("Settings updated"); closeSettings(); }}>Save Changes</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}