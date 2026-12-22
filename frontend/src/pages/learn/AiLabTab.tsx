import { BookOpen, Brain, FileText, GraduationCap, Library, StickyNote } from "lucide-react";
import Card from "../../components/Card";
import { Button } from "../../components/ui";
import SavedMaterial from "../../components/SavedMaterial";
import LiveLibrary from "../../components/LiveLibrary";
import AIStudio from "../../components/AIStudio";
import { type LearnPage } from "./useLearnPage";

export default function AiLabTab({ pg }: { pg: LearnPage }) {
  const { aiTool, setAiTool, aiInput, setAiInput, aiProcessing, aiResult, runAiTool } = pg;
  return (
    <section>
      <AIStudio mode="study" />
      <LiveLibrary mode="lab" />
      <SavedMaterial />
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">AI STUDY LAB</p>
      <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">Intelligent study tools</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-4">
        {[
          { id: "doubt", label: "Doubt Solver", icon: Brain },
          { id: "explain", label: "Topic Explainer", icon: BookOpen },
          { id: "summarize", label: "Summarizer", icon: FileText },
          { id: "notes", label: "Notes Generator", icon: StickyNote },
          { id: "flashcards", label: "Flashcard Generator", icon: Library },
          { id: "quiz", label: "Quiz Generator", icon: GraduationCap },
        ].map((tool) => (
          <Card key={tool.id} className={`cursor-pointer p-4 transition ${aiTool === tool.id ? "border-indigo-300 bg-indigo-50/50" : "hover:shadow-md"}`} onClick={() => setAiTool(tool.id)}>
            <tool.icon size={20} className="text-indigo-600" />
            <p className="mt-2 font-medium text-[var(--color-text)]">{tool.label}</p>
          </Card>
        ))}
      </div>
      {aiTool && (
        <Card className="mt-4 p-5">
          <p className="text-sm font-medium text-[var(--color-text)] capitalize">{aiTool.replace("-", " ")}</p>
          <textarea
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            placeholder={aiTool === "doubt" ? "What is deadlock in OS?" : "Enter topic or material..."}
            className="mt-3 min-h-24 w-full rounded-lg border border-[var(--color-border)] p-3 text-sm"
          />
          <Button className="mt-3" onClick={() => runAiTool(aiTool)} disabled={aiProcessing}>
            {aiProcessing ? "Generating..." : "Generate"}
          </Button>
          {aiResult && <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm text-[var(--color-text-secondary)]">{aiResult}</pre>}
        </Card>
      )}
    </section>
  );
}
