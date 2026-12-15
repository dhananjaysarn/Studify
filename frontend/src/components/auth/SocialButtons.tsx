import { PROVIDERS, providerSignIn } from "../../services/supabase";

export default function SocialButtons({ onError }: { onError: (m: string) => void }) {
  return (
    <div>
      <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[var(--color-text-muted)]"><span className="h-px flex-1 bg-[var(--color-border)]" />or continue with<span className="h-px flex-1 bg-[var(--color-border)]" /></div>
      <div className="grid grid-cols-2 gap-2.5">
        {PROVIDERS.map((p, i) => (
          <button key={p.id} type="button" onClick={async () => { const r = await providerSignIn(p.id); if (!r.ok) onError(r.message); }}
            className={`flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-2.5 text-sm font-medium text-[var(--color-text)] transition hover:border-[var(--color-primary)] ${i === 0 ? "col-span-2" : ""}`}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[10px] font-bold text-[var(--color-primary)]">{p.mark}</span>{p.label}
          </button>))}
      </div>
    </div>
  );
}
