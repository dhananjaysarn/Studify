import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthShell from "../components/auth/AuthShell";
import MfaStep from "../components/auth/MfaStep";
import { useAppContext } from "../context/AppContext";
import { pendingMfa, supabase, supabaseSignOut } from "../services/supabase";

/** Landing page after Google/GitHub/Discord/etc. Finishes sign-in, adding the authenticator step when the account has one. */
export default function AuthCallback() {
  const navigate = useNavigate();
  const { finishExternalLogin } = useAppContext();
  const [mfa, setMfa] = useState<{ factorId: string } | null>(null);
  const [error, setError] = useState("");

  async function finish() {
    if (await finishExternalLogin()) navigate("/dashboard", { replace: true });
    else { setError("We couldn't finish signing you in."); await supabaseSignOut(); }
  }
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!supabase) return setError("Sign-in is not configured.");
      const { data } = await supabase.auth.getSession(); // completes the PKCE code exchange from the URL
      if (!alive) return;
      if (!data.session) return setError("That sign-in link expired. Please try again.");
      const m = await pendingMfa();
      if (!alive) return;
      if (m) setMfa(m); else await finish();
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthShell title={mfa ? "One more step" : error ? "Sign-in problem" : "Signing you in…"} subtitle={mfa ? "Two-step verification keeps your account safe." : "Just a moment."}>
      {mfa ? <MfaStep factorId={mfa.factorId} onDone={finish} onCancel={async () => { await supabaseSignOut(); navigate("/login"); }} />
        : error ? <div className="space-y-4"><p role="alert" className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-sm text-[var(--color-danger)]">{error}</p><button className="w-full rounded-xl bg-[var(--color-primary)] py-3 text-sm text-white" onClick={() => navigate("/login")}>Back to sign in</button></div>
        : <p className="text-center text-sm text-[var(--color-text-secondary)]">Checking your account securely…</p>}
    </AuthShell>
  );
}
