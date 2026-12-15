import { useEffect, useRef } from "react";
import { api } from "../services/api";

const KEY = "studify_study_profile";

/** Keeps learner details, schedule and links on the server so they follow the student to any device.
 *  Photos/documents stay local (not synced). Server copy wins on first load. */
export default function ProfileSync() {
  const timer = useRef<number | undefined>(undefined);
  const applying = useRef(false);
  useEffect(() => {
    if (!api.isConfigured) return;
    let alive = true;
    (async () => {
      try {
        const r = await api.get<{ data: Record<string, unknown> }>("/toolkit/profile/");
        const remote = r?.data ?? {};
        if (!alive) return;
        if (Object.keys(remote).length) {
          const local = JSON.parse(localStorage.getItem(KEY) ?? "{}");
          applying.current = true;
          localStorage.setItem(KEY, JSON.stringify({ ...local, ...remote }));
          window.dispatchEvent(new Event("studify:profile"));
          setTimeout(() => { applying.current = false; }, 100);
        }
      } catch { /* offline: keep local copy */ }
    })();
    const push = () => {
      if (applying.current) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        try {
          const { learner, schedule, links } = JSON.parse(localStorage.getItem(KEY) ?? "{}");
          void api.put("/toolkit/profile/", { learner: learner ?? {}, schedule: schedule ?? {}, links: links ?? {} }).catch(() => undefined);
        } catch { /* ignore */ }
      }, 1500);
    };
    window.addEventListener("studify:profile", push);
    return () => { alive = false; window.removeEventListener("studify:profile", push); window.clearTimeout(timer.current); };
  }, []);
  return null;
}
