import { useEffect, useRef, useState } from "react";
import AIStudio from "../components/AIStudio";
import ChatPanel from "./aimentor/ChatPanel";
import FlashcardsPanel from "./aimentor/FlashcardsPanel";
import QuizPanel from "./aimentor/QuizPanel";
import StudyPlanPanel from "./aimentor/StudyPlanPanel";
import { useAIMentorPage } from "./aimentor/useAIMentorPage";

const CHOICES = [
  { id: "ask", icon: "💬", label: "Ask a question", text: "Chat and get simple answers" },
  { id: "tools", icon: "🧰", label: "Study tools", text: "Photo doubts, quiz, flashcards, plan" },
] as const;

export default function AIMentor() {
  const pg = useAIMentorPage();
  const { mode, setMode, clearAiConversation } = pg;
  const [view, setView] = useState<"ask" | "tools">("ask");
  const panel = useRef<HTMLDivElement>(null);
  const scroll = () => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  useEffect(() => {
    const t = window.setTimeout(scroll, 400);
    return () => window.clearTimeout(t);
  }, [view, mode]);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">AI Brain</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">Choose one and start.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {CHOICES.map((c) => (
            <button key={c.id} type="button" aria-pressed={view === c.id} onClick={() => { setView(c.id); setMode("chat"); scroll(); }}
              className={`rounded-xl border p-3 text-left ${view === c.id ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]" : "border-[var(--color-border)]"}`}>
              <span className="block text-sm font-semibold text-[var(--color-text)]"><span aria-hidden="true">{c.icon} </span>{c.label}</span>
              <span className="block text-xs text-[var(--color-text-secondary)]">{c.text}</span>
            </button>
          ))}
        </div>
      </header>

      <div ref={panel} className="min-w-0 scroll-mt-20 space-y-3">
        {view === "tools" ? (
          <AIStudio mode="study" />
        ) : mode === "quiz" || mode === "flashcards" || mode === "study-plan" ? (
          <>
            <button type="button" onClick={() => setMode("chat")} className="py-2 text-sm font-semibold text-[var(--color-primary)]">← Back to chat</button>
            {mode === "quiz" && <QuizPanel pg={pg} />}
            {mode === "flashcards" && <FlashcardsPanel pg={pg} />}
            {mode === "study-plan" && <StudyPlanPanel pg={pg} />}
          </>
        ) : (
          <>
            <ChatPanel pg={pg} />
            <button type="button" onClick={clearAiConversation} className="py-2 text-sm text-[var(--color-text-secondary)] underline">Clear chat</button>
          </>
        )}
      </div>
    </div>
  );
}
