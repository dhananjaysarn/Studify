import { createClient, type Provider } from "@supabase/supabase-js";
import { appUrl } from "../utils/appUrl";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY; // the public "anon" key: safe in the browser, protected by server rules

export const supabaseEnabled = Boolean(url && key);
export const supabase = supabaseEnabled
  ? createClient(url as string, key as string, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } })
  : null;

const ALL_PROVIDERS: { id: Provider; label: string; mark: string }[] = [
  { id: "google", label: "Google", mark: "G" },
  { id: "github", label: "GitHub", mark: "GH" },
  { id: "discord", label: "Discord", mark: "D" },
  { id: "azure", label: "Microsoft", mark: "M" },
  { id: "linkedin_oidc", label: "LinkedIn", mark: "in" },
];

/**
 * Sign-in buttons shown to students. Each one must also be switched on in Supabase > Authentication > Providers.
 * Default: Google and GitHub. Add more with VITE_AUTH_PROVIDERS, e.g. "google,github,discord,azure,linkedin_oidc".
 */
const enabledIds = String(import.meta.env.VITE_AUTH_PROVIDERS ?? "google,github").split(",").map((x) => x.trim()).filter(Boolean);
export const PROVIDERS = ALL_PROVIDERS.filter((p) => enabledIds.includes(p.id));

export type AuthResult =
  | { ok: true }
  | { ok: false; message: string; needsVerification?: boolean; needsMfa?: { factorId: string } };

const messages: Record<string, string> = {
  invalid_credentials: "Incorrect email or password.",
  email_not_confirmed: "Please verify your email first. Check your inbox for the link.",
  user_already_exists: "An account with this email already exists. Try signing in.",
  weak_password: "Password needs at least 8 characters with one small letter, one capital letter, one number and one special symbol.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes.",
  over_email_send_rate_limit: "Too many emails sent. Please wait a few minutes.",
  mfa_verification_failed: "That code isn't right. Check your authenticator app and try again.",
};
const explain = (e: { code?: string; message?: string } | null) => messages[e?.code ?? ""] ?? "Something went wrong. Please try again.";

export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession(); // refreshes an expiring token automatically
  return data.session?.access_token ?? null;
}

/** After the first step, check whether a second factor is still needed. */
export async function pendingMfa(): Promise<{ factorId: string } | null> {
  if (!supabase) return null;
  const { data: lvl } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (lvl?.nextLevel !== "aal2" || lvl.currentLevel === "aal2") return null;
  const { data: f } = await supabase.auth.mfa.listFactors();
  const factor = f?.totp?.find((x) => x.status === "verified");
  return factor ? { factorId: factor.id } : null;
}

export async function emailSignIn(email: string, password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, message: "Sign-in is not configured." };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, message: explain(error), needsVerification: error.code === "email_not_confirmed" };
  const mfa = await pendingMfa();
  return mfa ? { ok: false, message: "Enter your authenticator code.", needsMfa: mfa } : { ok: true };
}

export async function emailRegister(name: string, email: string, password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, message: "Sign-up is not configured." };
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: appUrl("/login") } });
  if (error) return { ok: false, message: explain(error) };
  if (!data.session) return { ok: false, needsVerification: true, message: "Almost there! We sent a verification link to your email. Open it, then sign in." };
  return { ok: true };
}

export async function providerSignIn(provider: Provider): Promise<AuthResult> {
  if (!supabase) return { ok: false, message: "Sign-in is not configured." };
  const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: appUrl("/auth/callback") } });
  return error ? { ok: false, message: "Couldn't start sign-in with that provider." } : { ok: true }; // browser leaves for the provider
}

export async function verifyMfa(factorId: string, code: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, message: "Not configured." };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
  return error ? { ok: false, message: explain(error) } : { ok: true };
}

export async function resetPassword(email: string): Promise<void> {
  if (supabase) await supabase.auth.resetPasswordForEmail(email, { redirectTo: appUrl("/auth/reset") }).catch(() => undefined); // never reveal if the email exists
}
export async function updatePassword(password: string): Promise<AuthResult> {
  if (!supabase) return { ok: false, message: "Not configured." };
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { ok: false, message: explain(error) } : { ok: true };
}
export async function supabaseSignOut(): Promise<void> { if (supabase) await supabase.auth.signOut(); }

export async function enrollTotp() {
  if (!supabase) throw new Error("Not configured.");
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Studify ${new Date().toISOString().slice(0, 10)}` });
  if (error || !data) throw new Error("Couldn't start authenticator setup.");
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}
export async function listTotp() {
  if (!supabase) return [];
  const { data } = await supabase.auth.mfa.listFactors();
  return (data?.totp ?? []).filter((f) => f.status === "verified");
}
export async function removeTotp(factorId: string) {
  if (!supabase) return;
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) throw new Error("Couldn't remove the authenticator.");
}
