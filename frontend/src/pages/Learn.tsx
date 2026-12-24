import { useAppContext } from "../context/AppContext";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "../components/ui";
import AcademicSetup from "../components/AcademicSetup";
import PaperLibrary from "../components/PaperLibrary";
import PaperSolver from "./learn/PaperSolver";
import StudentToolkit from "../components/StudentToolkit";
import { CgpaCalculator, NotesMaker } from "../components/StudyExtras";
import ExamMode from "../components/ExamMode";
import OfficialSources from "../components/OfficialSources";
import LiveFeed from "../components/LiveFeed";
import { learnFeeds } from "../data/liveFeedDefs";
import AiLabTab from "./learn/AiLabTab";
import DocumentsTab from "./learn/DocumentsTab";
import LearnModals from "./learn/LearnModals";
import MaterialsTab from "./learn/MaterialsTab";
import NotesTab from "./learn/NotesTab";
import OverviewTab from "./learn/OverviewTab";
import ResultsTab from "./learn/ResultsTab";
import ScheduleTab from "./learn/ScheduleTab";
import { useLearnPage } from "./learn/useLearnPage";

export default function Learn() {
  const pg = useLearnPage();
  const { navigate, sendAiMessage, showToast, recordPaperAttempt, academicProfile, subjects, average, dataError, reload, tab, setTab, activePaper, setActivePaper, tabs } = pg;
  const [showAll, setShowAll] = useState(false);
  const { loadFailed } = useAppContext();
  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-primary)]">Academic Learning OS</p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--color-text)] sm:text-4xl lg:text-5xl">Focused, intelligent study.</h1>
          <p className="text-sm leading-6 text-[var(--color-text-secondary)]">
            {academicProfile.semester ? `Semester ${academicProfile.semester} · ` : ""}
            {subjects.length} subject{subjects.length === 1 ? "" : "s"}
            {average !== null ? ` · Average ${average}%` : ""}
          </p>
        </div>
        <Button onClick={() => navigate("/ai-brain")}>
          <Sparkles size={16} /> Open AI Brain
        </Button>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 pb-2.5">
        {tabs.filter((item, index) => showAll || index < 5 || item.id === tab).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`whitespace-nowrap px-3.5 py-2 text-sm font-semibold tracking-normal transition-all ${
              tab === item.id ? "text-[var(--color-primary)] border-b-2 border-[var(--color-primary)]" : "text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
            }`}
          >
            {item.label}
          </button>
        ))}
        <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="px-3.5 py-2 text-sm font-semibold text-[var(--color-text-secondary)]">
          {showAll ? "Less" : "More…"}
        </button>
      </div>

      <div className="mb-6">
        <AcademicSetup subjects={subjects} reload={reload} />
        {dataError && (
          <p role="alert" className="mt-2 text-xs text-red-500">
            {dataError}
          </p>
        )}
      </div>

      {tab === "overview" && (loadFailed.length ? (
        <div role="alert" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-sm">
          <p>Your study data could not load, so totals are hidden. Your saved work is not deleted.</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-2 rounded-lg border border-[var(--color-border)] px-3 py-2 font-semibold">Try again</button>
        </div>
      ) : <OverviewTab pg={pg} />)}

      {tab === "materials" && <MaterialsTab pg={pg} />}

      {tab === "notes" && <NotesTab pg={pg} />}

      {tab === "papers" && (
        <section className="space-y-6">
          <PaperLibrary />
          <ExamMode />
          <OfficialSources group="papers" />
        </section>
      )}

      {tab === "schedule" && <ScheduleTab pg={pg} />}

      {tab === "results" && <ResultsTab pg={pg} />}

      {tab === "documents" && <DocumentsTab pg={pg} />}

      {tab === "live" && <LiveFeed feeds={learnFeeds(subjects.map((x) => x.name))} />}

      {tab === "toolkit" && (
        <div className="space-y-6">
          <NotesMaker />
          <CgpaCalculator />
          <StudentToolkit />
        </div>
      )}

      {tab === "ai-lab" && <AiLabTab pg={pg} />}

      <LearnModals pg={pg} />

      {/* Interactive Question Paper Solver */}
      {activePaper && (
        <PaperSolver
          paper={activePaper}
          onClose={() => setActivePaper(null)}
          onRecordAttempt={(attempt) => {
            recordPaperAttempt(attempt);
            showToast("Exam attempt evaluated and recorded!");
          }}
          onAskAi={(prompt) => {
            sendAiMessage(prompt);
            navigate("/ai-brain");
          }}
        />
      )}
    </div>
  );
}
