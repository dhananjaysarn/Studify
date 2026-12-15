import { useCallback, useEffect, useState } from "react";
import Card from "./Card";
import { api } from "../services/api";
import { enrollTotp, listTotp, removeTotp, supabaseEnabled, verifyMfa } from "../services/supabase";

type Status = { role: string; aal: string; provider: string; mfa_required: boolean; privileged_needs_mfa: boolean };
const inp = "w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm";

export default function MfaSettings() {
  const [factors, setFactors] = useState<{ id: string }[]>([]);
  const [status, setStatus] = useState<Status | null>(null);
  const [setup, setSetup] = useState<{ factorId: string; qr: string; secret: string } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setFactors(await listTotp());
    try { setStatus(((await api.get<{ data: Status }>("/auth/security/")) as { data: Status } | null)?.data ?? null); } catch { /* backend offline */ }
  }, []);
  useEffect(() => { if (supabaseEnabled) void load(); }, [load]);

  if (!supabaseEnabled) return (
    <Card className="p-5"><h2 className="text-base font-semibold">Account security</h2>
      <p className="mt-1 text-xs opacity-70">Two-step verification, Google/GitHub sign-in and session security turn on when Supabase is configured (see SETUP.md).</p></Card>);

  async function start() { setMsg(""); try { setSetup(await enrollTotp()); setCode(""); } catch (e) { setMsg(e instanceof Error ? e.message : "Failed."); } }
  async function confirm() {
    if (!setup) return;
    const r = await verifyMfa(setup.factorId, code);
    if (!r.ok) return setMsg(r.message);
    setSetup(null); setCode(""); setMsg("Two-step verification is now on. You'll be asked for a code each time you sign in."); await load();
  }
  async function remove(id: string) {
    // Order matters: prove a second factor first, tell the server to stop requiring one, then remove it.
    const r = await verifyMfa(id, code);
    if (!r.ok) return setMsg(r.message);
    try { await api.post("/auth/security/mfa-off/", {}); await removeTotp(id); setRemoving(null); setCode(""); setMsg("Two-step verification removed."); await load(); }
    catch (e) { setMsg(e instanceof Error && e.message ? e.message : "Staff accounts must keep two-step verification on."); }
  }

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold">Account security</h2>
      <p className="mt-1 text-xs opacity-70">Two-step verification asks for a 6-digit code from an authenticator app (Google Authenticator, Authy, Microsoft Authenticator, 1Password) after your password or social sign-in.</p>
      {status?.privileged_needs_mfa && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs">Your role ({status.role.replace("_", " ")}) can manage other people's data, so two-step verification is required for admin actions.</p>}
      <div className="mt-3 text-sm">
        {factors.length === 0 && !setup && <button onClick={start} className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-white">Turn on two-step verification</button>}
        {factors.map((f) => (
          <div key={f.id} className="flex items-center justify-between rounded-lg border p-3"><span>Authenticator app: <strong>active</strong></span>
            <button className="text-xs text-red-500" onClick={() => { setRemoving(f.id); setCode(""); setMsg(""); }}>Remove</button></div>))}
        {removing && <div className="mt-2 space-y-2"><p className="text-xs">Enter a current code to confirm removal.</p>
          <input className={inp} inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" />
          <div className="flex gap-2"><button className="rounded-lg bg-red-600 px-3 py-1.5 text-xs text-white" onClick={() => remove(removing)}>Confirm removal</button><button className="text-xs underline" onClick={() => setRemoving(null)}>Cancel</button></div></div>}
        {setup && <div className="space-y-3">
          <p className="text-xs">1. Scan this QR code with your authenticator app. 2. Enter the 6-digit code it shows.</p>
          <img src={setup.qr} alt="QR code for your authenticator app" className="h-40 w-40 rounded-lg border bg-white p-2" />
          <p className="text-[11px] opacity-70">Can't scan? Enter this key manually: <code className="break-all">{setup.secret}</code></p>
          <input className={inp} inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="123456" />
          <div className="flex gap-2"><button className="rounded-lg bg-[var(--color-primary)] px-4 py-1.5 text-white" onClick={confirm}>Verify and turn on</button><button className="text-xs underline" onClick={() => setSetup(null)}>Cancel</button></div></div>}
      </div>
      {msg && <p role="status" className="mt-3 text-xs">{msg}</p>}
    </Card>
  );
}
