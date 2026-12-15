import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/auth/AuthShell";
import MfaStep from "../components/auth/MfaStep";
import SocialButtons from "../components/auth/SocialButtons";
import { useAppContext } from "../context/AppContext";
import { emailSignIn, resetPassword, supabaseEnabled, supabaseSignOut } from "../services/supabase";

const field = "w-full rounded-xl border border-[var(--color-border)] bg-transparent px-4 py-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]";

export default function Login() {
  const { login, finishExternalLogin, getAuthError } = useAppContext();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [mfa, setMfa] = useState<{ factorId: string } | null>(null);

  async function finish() {
    const ok = await finishExternalLogin();
    if (ok) navigate("/dashboard"); else { setError("We couldn't open your account. Please try again."); await supabaseSignOut(); setMfa(null); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setInfo("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    setLoading(true);
    if (supabaseEnabled) {
      const r = await emailSignIn(email.trim(), password);
      if (!r.ok && r.needsMfa) { setLoading(false); return setMfa(r.needsMfa); }
      if (!r.ok) { setLoading(false); return setError(r.message); }
      await finish();
    } else if (await login(email, password)) navigate("/dashboard");
    else setError(getAuthError() || "Incorrect email or password.");
    setLoading(false);
  }

  return (
    <AuthShell title={mfa ? "One more step" : "Welcome back"} subtitle={mfa ? "Two-step verification keeps your account safe." : "Pick up right where you left off."}>
      {mfa ? <MfaStep factorId={mfa.factorId} onDone={finish} onCancel={async () => { await supabaseSignOut(); setMfa(null); }} /> : (
        <>
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div><label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">Email</label>
              <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" className={field} /></div>
            <div><div className="mb-1.5 flex items-center justify-between"><label htmlFor="password" className="text-xs font-medium text-[var(--color-text-secondary)]">Password</label>
              <button type="button" className="text-xs text-[var(--color-primary)]" onClick={async () => {
                if (!supabaseEnabled) return setError("Password reset needs Supabase to be configured.");
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter your email first.");
                await resetPassword(email); setError(""); setInfo("If an account exists for that email, we've sent a reset link.");
              }}>Forgot password?</button></div>
              <div className="relative"><input id="password" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} pr-11`} />
                <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></div>
            {error && <p role="alert" className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">{error}</p>}
            {info && <p role="status" className="rounded-lg bg-[var(--color-primary-soft)] px-3 py-2 text-xs text-[var(--color-text)]">{info}</p>}
            <button disabled={loading} className="w-full rounded-xl bg-[var(--color-primary)] py-3 text-sm font-medium text-white shadow-sm transition hover:opacity-95">{loading ? "Signing in…" : "Sign in"}</button>
          </form>
          {supabaseEnabled && <SocialButtons onError={setError} />}
          <p className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">New to Studify? <Link to="/register" className="font-medium text-[var(--color-primary)]">Create an account</Link></p>
        </>)}
    </AuthShell>
  );
}
