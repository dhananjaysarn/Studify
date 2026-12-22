import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "./Card";
import Modal from "./Modal";
import { Button } from "./ui";
import { api } from "../services/api";
import { useAppContext } from "../context/AppContext";

const URL = "/auth/delete-account/";
const field = "mt-1 w-full rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";

export default function DeleteAccount() {
  const { logout } = useAppContext();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [needsPassword, setNeedsPassword] = useState(true);
  const [secret, setSecret] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function start() {
    setSecret(""); setConfirm(""); setError("");
    try {
      const info = await api.get<{ needs_password: boolean }>(URL);
      setNeedsPassword(info?.needs_password ?? true);
      setOpen(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach the server.");
    }
  }

  async function remove(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      await api.post(URL, { confirm, [needsPassword ? "password" : "email"]: secret });
      logout();
      navigate("/", { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the account.");
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="text-base font-semibold">Delete account</h2>
      <p className="mt-1 text-sm text-[var(--color-text-secondary)]">Permanently removes your profile, study data, files and messages. This cannot be undone.</p>
      <Button className="mt-3" onClick={() => void start()}>Delete my account</Button>
      {!open && error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
      <Modal open={open} onClose={() => setOpen(false)} title="Delete account">
        <form className="space-y-3" onSubmit={(e) => void remove(e)}>
          <label className="block text-sm">{needsPassword ? "Your password" : "Your account email"}
            <input required className={field} type={needsPassword ? "password" : "email"} autoComplete={needsPassword ? "current-password" : "email"} value={secret} onChange={(e) => setSecret(e.target.value)} /></label>
          <label className="block text-sm">Type DELETE to confirm
            <input required className={field} value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <Button type="submit" disabled={busy || confirm !== "DELETE"}>{busy ? "Deleting..." : "Delete permanently"}</Button>
        </form>
      </Modal>
    </Card>
  );
}
