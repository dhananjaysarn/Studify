import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthShell from "../components/auth/AuthShell";
import { supabaseSignOut, updatePassword } from "../services/supabase";
import { PASSWORD_RULES_MESSAGE, passwordMeetsRules } from "../utils/passwordRules";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [cf, setCf] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!passwordMeetsRules(pw)) return setErr(PASSWORD_RULES_MESSAGE);
    if (pw !== cf) return setErr("Passwords don't match.");
    setBusy(true); const r = await updatePassword(pw); setBusy(false);
    if (!r.ok) return setErr(r.message);
    await supabaseSignOut(); navigate("/login");
  }
  const f = "w-full rounded-xl border border-[var(--color-border)] bg-transparent px-4 py-3 text-sm";
  return (
    <AuthShell title="Choose a new password" subtitle="Pick something only you would know.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <input type="password" autoComplete="new-password" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} className={f} />
        <input type="password" autoComplete="new-password" placeholder="Confirm password" value={cf} onChange={(e) => setCf(e.target.value)} className={f} />
        {err && <p role="alert" className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">{err}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-[var(--color-primary)] py-3 text-sm font-medium text-white">{busy ? "Saving…" : "Save password"}</button>
      </form>
    </AuthShell>
  );
}
