import { ChevronLeft, ChevronRight, Layers } from "lucide-react";
import Card from "../../components/Card";
import { Button } from "../../components/ui";
import { type AIMentorPage } from "./useAIMentorPage";

export default function FlashcardsPanel({ pg }: { pg: AIMentorPage }) {
  const { setMode, activeFlashcards, currentCardIndex, setCurrentCardIndex, isFlipped, setIsFlipped, send } = pg;
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between border-b border-[var(--color-border-soft)] pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[var(--color-primary-soft)] p-2.5 text-indigo-600">
            <Layers size={22} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-text)]">Spaced Repetition Flashcards</h2>
            <p className="text-xs text-[var(--color-text-secondary)]">Click card to reveal answer. Memorize key formulas and definitions.</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setMode("chat")}>
          Close Flashcards
        </Button>
      </div>

      {activeFlashcards && activeFlashcards.length > 0 ? (
        <div className="mt-6 space-y-6">
          <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
            <span>
              Card {currentCardIndex + 1} of {activeFlashcards.length}
            </span>
            <span>Click anywhere on card to flip</span>
          </div>

          <button
            type="button"
            onClick={() => setIsFlipped(!isFlipped)}
            className="flex min-h-[220px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-gradient-to-br from-indigo-50/40 via-white to-violet-50/30 p-8 text-center shadow-xs transition hover:border-indigo-400"
          >
            <span className="text-[11px] font-bold tracking-wider text-indigo-600 uppercase">{isFlipped ? "Answer / Explanation" : "Question / Concept"}</span>
            <p className="mt-4 text-base font-semibold text-[var(--color-text)] leading-relaxed">{isFlipped ? activeFlashcards[currentCardIndex].back : activeFlashcards[currentCardIndex].front}</p>
            <span className="mt-6 text-[11px] text-[var(--color-text-muted)]">{isFlipped ? "Tap to flip back" : "Tap to reveal answer"}</span>
          </button>

          <div className="flex items-center justify-between border-t border-[var(--color-border-soft)] pt-4">
            <Button
              variant="secondary"
              size="sm"
              disabled={currentCardIndex === 0}
              onClick={() => {
                setCurrentCardIndex((c) => Math.max(0, c - 1));
                setIsFlipped(false);
              }}
            >
              <ChevronLeft size={16} /> Previous
            </Button>
            <span className="text-xs font-medium text-[var(--color-text-secondary)]">
              {currentCardIndex + 1} / {activeFlashcards.length}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentCardIndex === activeFlashcards.length - 1}
              onClick={() => {
                setCurrentCardIndex((c) => Math.min(activeFlashcards.length - 1, c + 1));
                setIsFlipped(false);
              }}
            >
              Next <ChevronRight size={16} />
            </Button>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-[var(--color-text-secondary)]">No active flashcards. Ask the AI Tutor to generate a deck!</p>
          <Button
            className="mt-4"
            onClick={() => {
              send("Create flashcards for Database Normalization 1NF to BCNF");
              setMode("chat");
            }}
          >
            Generate Flashcards
          </Button>
        </div>
      )}
    </Card>
  );
}
