import { useSearchParams } from "react-router-dom";
import CareerStart from "../components/CareerStart";
import CareerGuidance from "../components/CareerGuidance";
import InterviewPractice from "../components/InterviewPractice";
import ResumeBuilder from "../components/ResumeBuilder";
import Discover from "./Discover";

const TABS = [["start", "Start here"], ["guidance", "Guidance & jobs"], ["interview", "Interview practice"], ["resume", "Resume"], ["opportunities", "All opportunities"]] as const;

export default function Career() {
  const [params, setParams] = useSearchParams();
  const q = params.get("tab");
  const tab = q === "opportunities" ? "opportunities" : q === "resume" ? "resume" : q === "interview" ? "interview" : q === "guidance" ? "guidance" : "start";
  return (
    <div className="space-y-6">
      <div role="tablist" className="flex flex-wrap gap-2">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setParams(id === "start" ? {} : { tab: id })}
            className={`rounded-full border px-4 py-1.5 text-sm ${tab === id ? "bg-[var(--color-primary)] text-white" : ""}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "start" ? <CareerStart /> : tab === "guidance" ? <CareerGuidance /> : tab === "interview" ? <InterviewPractice /> : tab === "resume" ? <ResumeBuilder /> : <Discover />}
    </div>
  );
}
