import { Download } from "lucide-react";
import { useState } from "react";
import { useInstallApp } from "../hooks/useInstallApp";
import { promptInstall } from "../services/pwa";
import Modal from "./Modal";

type Props = { variant?: "navbar" | "icon" };

/** "Install app" button. One tap opens the browser's install window; where a browser has none, it shows the steps. */
export default function InstallAppButton({ variant = "navbar" }: Props) {
  const { installed, canPrompt, ios } = useInstallApp();
  const [help, setHelp] = useState(false);
  if (installed) return null; // already running as an app

  const install = async () => {
    if (canPrompt && (await promptInstall()) !== "unavailable") return;
    setHelp(true);
  };

  const steps = ios
    ? ["Tap the Share button in Safari (the square with an arrow).", "Scroll down and tap Add to Home Screen.", "Tap Add. Studify opens like an app from your home screen."]
    : ["Open your browser menu (the three dots).", "Choose Install Studify, Install app or Add to Home screen.", "Confirm. Studify opens in its own window like an app."];

  return (
    <>
      {variant === "navbar" ? (
        <button
          type="button"
          onClick={install}
          className="public-header-install inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm"
        >
          <Download size={14} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Install app</span>
        </button>
      ) : (
        <button type="button" onClick={install} aria-label="Install app" title="Install app" className="rounded-xl p-2.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)]">
          <Download size={18} aria-hidden="true" />
        </button>
      )}
      <Modal open={help} onClose={() => setHelp(false)} title="Install Studify" description="Add Studify to your device. It opens in its own window and loads faster.">
        <ol className="list-decimal space-y-2 pl-5 text-sm text-[var(--color-text)]">
          {steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <p className="mt-4 text-xs text-[var(--color-text-muted)]">
          {ios ? "On iPhone and iPad this only works in Safari." : "No install option in your menu? Use Chrome, Edge or Samsung Internet. On iPhone use Safari."}
        </p>
      </Modal>
    </>
  );
}
