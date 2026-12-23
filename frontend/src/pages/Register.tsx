import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/auth/AuthShell";
import SocialButtons from "../components/auth/SocialButtons";
import { useAppContext } from "../context/AppContext";
import { emailRegister, supabaseEnabled } from "../services/supabase";
import { PASSWORD_RULES, PASSWORD_RULES_MESSAGE, passwordMeetsRules } from "../utils/passwordRules";

const field = "w-full rounded-xl border border-[var(--color-border)] bg-transparent px-4 py-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]";

export default function Register() {
  const { register, getAuthError } = useAppContext();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "" });
  const [terms, setTerms] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    if (!f.name.trim()) return setError("Please tell us your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return setError("Enter a valid email address.");
    if (!passwordMeetsRules(f.password)) return setError(PASSWORD_RULES_MESSAGE);
    if (f.password !== f.confirm) return setError("Passwords don't match.");
    if (!terms) return setError("Please accept the terms to continue.");
    setLoading(true);
    if (supabaseEnabled) {
      const r = await emailRegister(f.name.trim(), f.email.trim(), f.password);
      setLoading(false);
      if (r.ok) navigate("/dashboard"); else if (r.needsVerification) setDone(r.message); else setError(r.message);
      return;
    }
    const ok = await register(f.name, f.email, f.password);
    setLoading(false);
    if (ok) navigate("/dashboard"); else setError(getAuthError() || "Registration failed. Please try again.");
  }

  if (done) return (
    <AuthShell title="Check your email" subtitle="One quick step to keep your account safe.">
      <p className="rounded-xl bg-[var(--color-primary-soft)] p-4 text-sm text-[var(--color-text)]">{done}</p>
      <Link to="/login" className="mt-5 block rounded-xl bg-[var(--color-primary)] py-3 text-center text-sm font-medium text-white">Go to sign in</Link>
    </AuthShell>);

  return (
    <AuthShell title="Create your account" subtitle="Start your journey. It takes a minute.">
      <form onSubmit={submit} className="space-y-3.5" noValidate>
        <div><label htmlFor="name" className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">Full name</label><input id="name" autoComplete="name" value={f.name} onChange={set("name")} className={field} /></div>
        <div><label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">Email</label><input id="email" type="email" autoComplete="email" value={f.email} onChange={set("email")} placeholder="you@college.edu" className={field} /></div>
        <div><label htmlFor="pw" className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">Password</label>
          <div className="relative"><input id="pw" type={show ? "text" : "password"} autoComplete="new-password" value={f.password} onChange={set("password")} className={`${field} pr-11`} />
            <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
          {f.password && <ul className="mt-2 space-y-1" aria-label="Password requirements">{PASSWORD_RULES.map((r) => { const ok = r.test(f.password); return <li key={r.id} className={`text-[11px] ${ok ? "text-emerald-600" : "text-[var(--color-text-muted)]"}`}>{ok ? "✓" : "○"} {r.label}</li>; })}</ul>}</div>
        <div><label htmlFor="cf" className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">Confirm password</label><input id="cf" type={show ? "text" : "password"} autoComplete="new-password" value={f.confirm} onChange={set("confirm")} className={field} /></div>
        <label className="flex items-start gap-2 text-xs text-[var(--color-text-secondary)]"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 accent-[var(--color-primary)]" />I agree to the terms and privacy policy. My data stays mine.</label>
        {error && <p role="alert" className="rounded-lg bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">{error}</p>}
        <button disabled={loading} className="w-full rounded-xl bg-[var(--color-primary)] py-3 text-sm font-medium text-white shadow-sm">{loading ? "Creating account…" : "Create account"}</button>
        <p className="text-center text-xs opacity-70">By creating an account you accept the <a className="underline" href="/terms">Terms</a> and <a className="underline" href="/privacy">Privacy Policy</a>.</p>
</form>
      {supabaseEnabled && <SocialButtons onError={setError} />}
      <p className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">Already have an account? <Link to="/login" className="font-medium text-[var(--color-primary)]">Sign in</Link></p>
    </AuthShell>
  );
}
