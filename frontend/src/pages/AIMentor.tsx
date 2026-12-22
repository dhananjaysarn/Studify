import AIStudio from "../components/AIStudio";
import AIMentorHeader from "./aimentor/AIMentorHeader";
import AIMentorSidebar from "./aimentor/AIMentorSidebar";
import ChatPanel from "./aimentor/ChatPanel";
import DoubtPanel from "./aimentor/DoubtPanel";
import FlashcardsPanel from "./aimentor/FlashcardsPanel";
import QuizPanel from "./aimentor/QuizPanel";
import StudyPlanPanel from "./aimentor/StudyPlanPanel";
import { useAIMentorPage } from "./aimentor/useAIMentorPage";

export default function AIMentor() {
  const pg = useAIMentorPage();
  const { mode } = pg;
  return (
    <div className="space-y-4">
      <AIMentorHeader pg={pg} />

      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        <AIMentorSidebar pg={pg} />
        {/* Right Panel: Content Area */}
        <div className="min-w-0">
          <details className="mb-4 rounded-2xl border border-[var(--color-border)] p-4" open>
            <summary className="cursor-pointer text-sm font-semibold">Study tools: doubts (with photo), quiz, flashcards, study plan, syllabus, repeated topics</summary>
            <div className="mt-3">
              <AIStudio mode="study" />
            </div>
          </details>
          {mode === "chat" && <ChatPanel pg={pg} />}

          {/* Dedicated Doubt Solver Mode */}
          {mode === "doubt" && <DoubtPanel pg={pg} />}

          {/* Interactive Quiz Mode */}
          {mode === "quiz" && <QuizPanel pg={pg} />}

          {/* Interactive Flashcards Mode */}
          {mode === "flashcards" && <FlashcardsPanel pg={pg} />}

          {/* Interactive Study Plan Mode */}
          {mode === "study-plan" && <StudyPlanPanel pg={pg} />}
        </div>
      </div>
    </div>
  );
}
