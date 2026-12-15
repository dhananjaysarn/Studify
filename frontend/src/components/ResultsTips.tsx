import { useState } from "react";
import { runAiTask } from "../services/aiTools";
import { useStudyProfile } from "../store/studyProfile";
import type { Result } from "../types";

export default function ResultsTips({ results }: { results: Result[] }) {
  const { profile } = useStudyProfile();
  const [tips, setTips] = useState<any>(null);
  const [err, setErr] = useState("");
  const weak = [...results].sort((a, b) => a.marks - b.marks).slice(0, 2);
  const avg = results.length ? Math.round(results.reduce((t, r) => t + r.marks, 0) / results.length) : 0;
  return (
    <div className="mt-4 rounded-2xl border p-4 text-sm">
      <p className="font-semibold">How to improve</p>
      <p className="mt-1">Average {avg}%. {weak.length ? `Focus first on ${weak.map((w) => `${w.subject} (${w.marks}%)`).join(" and ")}.` : ""}</p>
      <button className="mt-2 rounded-lg border px-3 py-1 text-xs" onClick={async () => {
        try { setErr(""); setTips(await runAiTask("results_tips", { results }, profile)); } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
      }}>Get personalised AI tips</button>
      {err && <p className="mt-2 text-red-500">{err}</p>}
      {tips && <div className="mt-3 space-y-1"><p>{tips.summary}</p><ul className="ml-4 list-disc">{(tips.tips ?? []).map((t: string, i: number) => <li key={i}>{t}</li>)}</ul></div>}
    </div>
  );
}
