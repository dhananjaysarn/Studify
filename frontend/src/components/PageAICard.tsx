import { Sparkles } from "lucide-react";

export const askAI = (q: string, format = "auto") => window.dispatchEvent(new CustomEvent("studify:ask", { detail: { q, format } }));

export default function PageAICard({ title, items }: { title: string; items: { label: string; q: string; format?: string }[] }) {
  return (
    <section className="rounded-2xl border border-[var(--color-border)] p-4">
      <p className="flex items-center gap-2 text-sm font-semibold"><Sparkles size={15} className="text-[var(--color-primary)]" />{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">{items.map((i) => (
        <button key={i.label} onClick={() => askAI(i.q, i.format)} className="rounded-full border px-3 py-1.5 text-xs hover:bg-indigo-50">{i.label}</button>))}</div>
    </section>
  );
}
