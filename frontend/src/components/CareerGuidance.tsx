import { Briefcase, Compass, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import { ROLE_GUIDES, ROLE_NAMES, hasSkill, resolveRole } from "../data/careerGuidance";
import { Badge, Button, ProgressBar } from "./ui";

export default function CareerGuidance() {
  const navigate = useNavigate();
  const { skills, career, student, projects, certifications, updateCareer, sendAiMessage } = useAppContext();
  const role = resolveRole(career.role || student.targetRole || "");
  const guide = ROLE_GUIDES[role];

  const { have, missing, readiness } = useMemo(() => {
    const have = guide.skills.filter((s) => hasSkill(s, skills));
    const missing = guide.skills.filter((s) => !hasSkill(s, skills));
    return { have, missing, readiness: Math.round((have.length / guide.skills.length) * 100) };
  }, [guide, skills]);

  const steps = useMemo(() => {
    const list: { title: string; body: string }[] = [];
    if (missing.length) list.push({ title: `Learn ${missing.slice(0, 3).join(", ")}`, body: "These are the most common skills for this role that are missing from your profile. Add them to Skills once you start." });
    if (projects.length < 2) list.push({ title: "Build a portfolio project", body: guide.project });
    else list.push({ title: "Make your best project stand out", body: `Next idea: ${guide.project}` });
    if (certifications.filter((c) => c.status === "Completed").length < 1) list.push({ title: "Earn one certificate", body: guide.certificate });
    list.push({ title: "Tip from recruiters", body: guide.tip });
    list.push({ title: "Start applying", body: "Apply to 3 matching roles a week, even before you feel ready. Track each one under Discover." });
    return list;
  }, [missing, projects.length, certifications, guide]);

  const mySkillNames = skills.filter((s) => s.progress >= 20).map((s) => s.name);
  return (
    <div className="space-y-6">
      <section className="studify-card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">Career guidance</p>
            <h2 className="text-xl font-bold">Your path to {role}</h2>
            <p className="text-sm text-[var(--color-muted)]">Based on the skills you have added ({mySkillNames.length} with progress).</p>
          </div>
          <label className="text-sm">
            <span className="mb-1 block text-xs text-[var(--color-muted)]">Target role</span>
            <select
              aria-label="Target role"
              value={role}
              onChange={(e) => void updateCareer({ role: e.target.value })}
              className="rounded-lg border bg-transparent px-3 py-2"
            >
              {ROLE_NAMES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-sm"><span>Skill readiness</span><span className="font-mono">{readiness}%</span></div>
          <ProgressBar value={readiness} tone={readiness >= 70 ? "emerald" : readiness >= 40 ? "amber" : "indigo"} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold">You already have</p>
            <div className="flex flex-wrap gap-2">{have.length ? have.map((s) => <Badge key={s} tone="emerald">{s}</Badge>) : <span className="text-sm text-[var(--color-muted)]">Add skills in Profile or Grow to see them here.</span>}</div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Still to learn</p>
            <div className="flex flex-wrap gap-2">{missing.length ? missing.map((s) => <Badge key={s} tone="amber">{s}</Badge>) : <span className="text-sm text-[var(--color-muted)]">You cover every core skill. Go deeper and build projects.</span>}</div>
          </div>
        </div>
      </section>

      <section className="studify-card space-y-3 p-5">
        <h3 className="flex items-center gap-2 font-semibold"><Compass size={18} /> Your next steps</h3>
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-white">{i + 1}</span>
              <div><p className="text-sm font-semibold">{s.title}</p><p className="text-sm text-[var(--color-muted)]">{s.body}</p></div>
            </li>
          ))}
        </ol>
        <Button
          variant="secondary"
          onClick={() => { void sendAiMessage(`Give me a 12 week roadmap to become a ${role}. I already know: ${have.join(", ") || "nothing yet"}. I still need: ${missing.join(", ")}.`); navigate("/ai-brain"); }}
        >
          <Sparkles size={16} /> Ask AI for a detailed roadmap
        </Button>
      </section>

      <Button variant="secondary" onClick={() => navigate("/discover?view=mine")}><Briefcase size={16} /> See jobs and internships in Discover</Button>
    </div>
  );
}
