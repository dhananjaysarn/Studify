import { useState } from "react";
import { Link } from "react-router-dom";
import { askAI } from "./PageAICard";
import { findHelp, HELPS } from "../utils/findHelp";

const TINTS = ["bg-amber-100", "bg-sky-100", "bg-violet-100", "bg-emerald-100", "bg-rose-100", "bg-orange-100", "bg-teal-100", "bg-indigo-100"];

export default function HelpFinder() {
  const [text, setText] = useState("");
  const matches = findHelp(text);
  const shown = matches.length ? matches : HELPS;
  return (
    <section className="mx-auto w-full max-w-2xl space-y-3 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6">
      <h1 className="text-2xl font-bold text-[var(--color-text)]">What do you need help with?</h1>
      <input type="search" aria-label="What do you need help with?" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type: exam, resume, internship…" className="w-full rounded-xl border border-[var(--color-border)] bg-transparent px-4 py-3 text-base" />
      {text.trim().length > 2 && (
        <button type="button" onClick={() => askAI(text.trim())} className="w-full rounded-xl bg-[var(--color-primary)] px-4 py-3 text-sm font-semibold text-white">Ask AI about “{text.trim()}”</button>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {shown.map((h) => (
          <Link key={h.to} to={h.to} className={`${TINTS[HELPS.indexOf(h)]} flex flex-col items-center gap-1 rounded-2xl p-3 text-center text-sm font-semibold text-stone-900 shadow-sm transition hover:-translate-y-1 hover:shadow-md active:scale-95 motion-reduce:transform-none`}>
            <span className="text-3xl" aria-hidden="true">{h.icon}</span>
            {h.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
