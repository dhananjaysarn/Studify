import { useState } from "react";
import { verifyMfa } from "../../services/supabase";

/** Second step of sign-in: the 6-digit code from the student's authenticator app. */
export default function MfaStep({ factorId, onDone, onCancel }: { factorId: string; onDone: () => void; onCancel: () => void }) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return setErr("Enter the 6-digit code.");
    setBusy(true); setErr("");
    const r = await verifyMfa(factorId, code);
    setBusy(false);
    if (r.ok) onDone(); else setErr(r.message);
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="rounded-xl bg-[var(--color-primary-soft)] p-3 text-sm text-[var(--color-text)]">Step 2 of 2: open your authenticator app and enter the 6-digit code for Studify.</div>
      <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        aria-label="6-digit code" placeholder="123456" className="w-full rounded-xl border border-[var(--color-border)] bg-transparent px-4 py-3 text-center text-2xl tracking-[.5em]" />
      {err && <p role="alert" className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">{err}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-[var(--color-primary)] py-3 text-sm font-medium text-white">{busy ? "Checking…" : "Verify and continue"}</button>
      <button type="button" onClick={onCancel} className="w-full text-xs text-[var(--color-text-secondary)] underline">Use a different account</button>
    </form>
  );
}
