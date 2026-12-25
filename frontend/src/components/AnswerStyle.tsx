import { useState } from "react";

const KEY = "studify_answer_style";
const DEFAULT = { detail: "medium", level: "easy", tone: "friendly" };

export function answerStyle(): { detail: string; level: string; tone: string } {
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return DEFAULT; }
}

const FIELDS = [
  { key: "detail", label: "Detail", options: [["short", "Short"], ["medium", "Medium"], ["detailed", "Detailed"]] },
  { key: "level", label: "Difficulty", options: [["easy", "Easy English"], ["normal", "Normal"], ["exam", "Exam level"]] },
  { key: "tone", label: "Tone", options: [["friendly", "Friendly"], ["professional", "Professional"], ["serious", "Serious"], ["human", "Human-like"]] },
] as const;

export default function AnswerStyle() {
  const [style, setStyle] = useState(answerStyle);
  return (
    <div className="grid w-full grid-cols-3 gap-2">
      {FIELDS.map((f) => (
        <label key={f.key} className="min-w-0 text-[11px] font-semibold text-[var(--color-text-secondary)]">
          {f.label}
          <select
            value={style[f.key]}
            onChange={(e) => {
              const next = { ...style, [f.key]: e.target.value };
              setStyle(next);
              try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
            }}
            className="mt-1 block w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-1 py-2 text-xs font-normal text-[var(--color-text)]"
          >
            {f.options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}
