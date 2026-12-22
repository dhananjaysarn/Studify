import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dropPushSubscription } from "../services/push";
import { supabaseSignOut } from "../services/supabase";
import { ApiError, api, authApi } from "../services/api";
import type { AppNotification, Student, User, UserSettings } from "../types";
import { type ApiRecord, number } from "./appHelpers";
import { mapNotifications, mapProfile, unwrapProfile } from "./appMappers";
import type { Theme } from "./appTypes";

const emptyStudent: Student = {
  id: "",
  name: "",
  email: "",
  phone: "",
  location: "",
  college: "",
  course: "",
  level: "",
  semester: "",
  about: "",
  profileCompleteness: 0,
  targetRole: "",
};

/** Who is signed in and their own profile: sign in/out, profile, settings, notifications. */
export function useProfileState(showToast: (message: string) => void) {
  const [student, setStudent] = useState<Student>(emptyStudent);
  const [theme] = useState<Theme>("dark");
  const [settings, setSettings] = useState<UserSettings>({ theme: "dark", notifications: true, emailDigest: false, reducedMotion: false, privacyMode: false });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem("studify_auth") === "true");
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    if (localStorage.getItem("studify_auth") !== "true") return null;
    try {
      const stored = localStorage.getItem("studify_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = "light";
    localStorage.setItem("studify_theme", theme);
    setSettings((current) => ({ ...current, theme }));
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-reduced-motion", settings.reducedMotion ? "true" : "false");
  }, [settings.reducedMotion]);

  const openSettings = useCallback(() => setIsSettingsOpen(true), []);
  const closeSettings = useCallback(() => setIsSettingsOpen(false), []);
  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings((s) => ({ ...s, ...updates, theme: "dark" }));
  }, []);

  const authErrorRef = useRef("");
  const getAuthError = useCallback(() => authErrorRef.current, []);
  const login = useCallback(async (email: string, password: string) => {
    authErrorRef.current = "";
    if (!email || !password) return false;

    try {
      const response = await authApi.login(email, password);
      if (!response) return false;
      localStorage.setItem("studify_token", response.access);
      localStorage.setItem("studify_refresh_token", response.refresh);
      localStorage.setItem("studify_auth", "true");
      localStorage.setItem("studify_user", JSON.stringify(response.user));
      setCurrentUser(response.user);
      setIsAuthenticated(true);
      return true;
    } catch (e) {
      // 429 = too many wrong passwords: the server's message says how long to wait
      authErrorRef.current = e instanceof ApiError && e.status === 429 ? e.message : "";
      return false;
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    authErrorRef.current = "";
    if (!name.trim() || !email.trim() || !password) return false;

    try {
      const response = await authApi.register({ name, email, password });
      if (!response) return false;
      localStorage.setItem("studify_token", response.access);
      localStorage.setItem("studify_refresh_token", response.refresh);
      localStorage.setItem("studify_auth", "true");
      localStorage.setItem("studify_user", JSON.stringify(response.user));
      setStudent((s) => ({ ...s, id: response.user.id, name: response.user.name, email: response.user.email }));
      setCurrentUser(response.user);
      setIsAuthenticated(true);
      return true;
    } catch (e) {
      authErrorRef.current = e instanceof ApiError && (e.status === 400 || e.status === 429) ? e.message : "";
      return false;
    }
  }, []);

  /** Called after a Supabase sign-in succeeds: the backend verifies the token and returns the user + role. */
  const finishExternalLogin = useCallback(async () => {
    try {
      const user = await authApi.me();
      if (!user) return false;
      localStorage.setItem("studify_auth", "true");
      localStorage.setItem("studify_user", JSON.stringify(user));
      setStudent((s) => ({ ...s, id: user.id, name: user.name, email: user.email }));
      setCurrentUser(user);
      setIsAuthenticated(true);
      return true;
    } catch {
      void supabaseSignOut();
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    void dropPushSubscription(); // the next person on this browser must not receive this account's chat alerts
    void supabaseSignOut();
    localStorage.removeItem("studify_auth");
    localStorage.removeItem("studify_token");
    localStorage.removeItem("studify_refresh_token");
    localStorage.removeItem("studify_user");
    setCurrentUser(null);
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      setCurrentUser(null);
      setIsAuthenticated(false);
      showToast("Your session expired. Please sign in again.");
    };
    window.addEventListener("studify:session-expired", handleSessionExpired);
    return () => window.removeEventListener("studify:session-expired", handleSessionExpired);
  }, [showToast]);

  const markNotificationRead = useCallback(
    async (id: string) => {
      try {
        const response = await api.patch<AppNotification>(`/notifications/${id}/mark_read/`, {});
        if (response) setNotifications((items) => items.map((item) => (item.id === id ? response : item)));
      } catch {
        showToast("Could not update notification");
      }
    },
    [showToast]
  );

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await api.post("/notifications/mark_all_read/", {});
      const response = await api.get<unknown>("/notifications/");
      if (response) setNotifications(mapNotifications(response));
    } catch {
      showToast("Could not update notifications");
    }
  }, [showToast]);

  const clearNotifications = useCallback(async () => {
    try {
      await Promise.all(notifications.map((item) => api.delete(`/notifications/${item.id}/`)));
      setNotifications([]);
    } catch {
      showToast("Could not clear notifications");
    }
  }, [notifications, showToast]);

  const updateStudent = useCallback(
    async (updates: Partial<Student>) => {
      try {
        let profileCompleteness = student.profileCompleteness;
        const response = await api.patch<ApiRecord>("/profile/", {
          ...(updates.name !== undefined ? { name: updates.name } : {}),
          ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
          ...(updates.location !== undefined ? { location: updates.location } : {}),
          ...(updates.college !== undefined ? { college: updates.college } : {}),
          ...(updates.course !== undefined ? { course: updates.course } : {}),
          ...(updates.level !== undefined ? { level: updates.level } : {}),
          ...(updates.semester !== undefined ? { semester: updates.semester } : {}),
          ...(updates.about !== undefined ? { about: updates.about } : {}),
          ...(updates.targetRole !== undefined ? { target_role: updates.targetRole } : {}),
          ...(updates.linkedin !== undefined ? { linkedin: updates.linkedin } : {}),
          ...(updates.github !== undefined ? { github: updates.github } : {}),
          ...(updates.portfolio !== undefined ? { portfolio: updates.portfolio } : {}),
        });
        if (response) profileCompleteness = number(unwrapProfile(response).profile_completeness, profileCompleteness);
        setStudent((current) => ({ ...current, ...updates, profileCompleteness }));
        showToast("Profile updated");
        return true;
      } catch {
        showToast("Could not update profile");
        return false;
      }
    },
    [showToast, student.profileCompleteness]
  );

  const hydrate = useCallback((profile: unknown, notificationsPayload: unknown) => {
    if (profile) setStudent((current) => mapProfile(profile, current));
    setNotifications(mapNotifications(notificationsPayload));
  }, []);

  const value = useMemo(
    () => ({
      student,
      currentUser,
      theme,
      settings,
      isSettingsOpen,
      openSettings,
      closeSettings,
      updateSettings,
      notifications,
      isAuthenticated,
      login,
      register,
      logout,
      finishExternalLogin,
      getAuthError,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      updateStudent,
    }),
    [
      student,
      currentUser,
      theme,
      settings,
      isSettingsOpen,
      openSettings,
      closeSettings,
      updateSettings,
      notifications,
      isAuthenticated,
      login,
      register,
      logout,
      finishExternalLogin,
      getAuthError,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      updateStudent,
    ]
  );

  return { value, hydrate, setStudent };
}
