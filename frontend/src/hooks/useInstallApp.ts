import { useSyncExternalStore } from "react";
import { getInstallInfo, subscribeInstall } from "../services/pwa";

/** { installed, canPrompt, ios } — updates by itself when the browser offers or finishes an install. */
export function useInstallApp() {
  return useSyncExternalStore(subscribeInstall, getInstallInfo, getInstallInfo);
}
