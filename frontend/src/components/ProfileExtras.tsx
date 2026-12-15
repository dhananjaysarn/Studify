import ThemedSelect from "./ui/ThemedSelect";
import ThemedDateTimePicker from "./ui/ThemedDateTimePicker";
import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import Card from "./Card";
import AttachFiles from "./AttachFiles";
import { useStudyProfile, type GalleryItem } from "../store/studyProfile";

const inp = "w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm";
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function ProfileExtras() {
  const { profile, update } = useStudyProfile();
  const { learner, schedule, gallery } = profile;
  // Edit a draft, then press Save to store it (no more half-saved keystrokes).
  const [lDraft, setLDraft] = useState(learner);
  const [sDraft, setSDraft] = useState(schedule);
  const [note, setNote] = useState("");
  useEffect(() => { setLDraft(learner); }, [JSON.stringify(learner)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSDraft(schedule); }, [JSON.stringify(schedule)]); // eslint-disable-line react-hooks/exhaustive-deps
  const setL = (k: keyof typeof learner, v: string) => setLDraft({ ...lDraft, [k]: v });
  const setS = (k: keyof typeof schedule, v: unknown) => setSDraft({ ...sDraft, [k]: v } as typeof schedule);
  const saveBtn = "mt-3 rounded-lg bg-[var(--color-primary)] px-4 py-1.5 text-sm text-white";

  function addFiles(files: FileList | null, category: string) {
    Array.from(files ?? []).forEach((f) => {
      if (f.size > 1_500_000) { alert(`${f.name} is over 1.5 MB. Please upload a smaller file.`); return; }
      const r = new FileReader();
      r.onload = () => {
        const item: GalleryItem = { id: crypto.randomUUID(), name: f.name, category, dataUrl: String(r.result), addedAt: new Date().toISOString() };
        update({ gallery: [...JSON.parse(localStorage.getItem("studify_study_profile") ?? "{}").gallery ?? [], item] });
      };
      r.readAsDataURL(f);
    });
  }

  return (
    <>
      <Card className="p-5">
        <h2 className="text-base font-semibold">Learner details</h2>
        <p className="text-xs opacity-70">Studify's AI uses these to match explanations, difficulty and plans to you.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {([["address", "Address"], ["course", "Course"], ["department", "Department"], ["year", "Year / Semester"], ["board", "University / Board"]] as const).map(([k, l]) => (
            <label key={k} className="text-xs">{l}<input className={inp} value={lDraft[k]} onChange={(e) => setL(k, e.target.value)} /></label>
          ))}
          <label className="text-xs">Level of understanding
            <ThemedSelect className={inp} value={lDraft.understanding} onChange={(e) => setL("understanding", e.target.value)}>{["Beginner", "Intermediate", "Advanced"].map((o) => <option key={o}>{o}</option>)}</ThemedSelect></label>
          <label className="text-xs">Preferred difficulty
            <ThemedSelect className={inp} value={lDraft.difficulty} onChange={(e) => setL("difficulty", e.target.value)}>{["Easy", "Medium", "Hard"].map((o) => <option key={o}>{o}</option>)}</ThemedSelect></label>
          <label className="text-xs">Class standing
            <ThemedSelect className={inp} value={lDraft.standing} onChange={(e) => setL("standing", e.target.value)}>{["Topper", "Average", "Backbencher"].map((o) => <option key={o}>{o}</option>)}</ThemedSelect></label>
          <label className="text-xs sm:col-span-2">Goals<textarea className={inp} value={lDraft.goals} onChange={(e) => setL("goals", e.target.value)} /></label>
        </div>
        <button type="button" className={saveBtn} onClick={() => { update({ learner: lDraft }); setNote("Learner details saved."); }}>Save learner details</button>
      </Card>

      <Card className="p-5">
        <h2 className="text-base font-semibold">My schedule</h2>
        <p className="text-xs opacity-70">Your daily routine in Learn → Schedule is built from this.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {([["wake", "Wake up"], ["sleep", "Sleep"], ["collegeStart", "College starts"], ["collegeEnd", "College ends"]] as const).map(([k, l]) => (
            <label key={k} className="text-xs">{l}<ThemedDateTimePicker type="time" value={sDraft[k]} onChange={(time) => setS(k, time)} aria-label={l} /></label>
          ))}
          <label className="text-xs">Study hours / day<input type="number" min={0} max={12} step={0.5} className={inp} value={sDraft.studyHours} onChange={(e) => setS("studyHours", Number(e.target.value))} /></label>
          <label className="text-xs">Next exam date<ThemedDateTimePicker type="date" value={sDraft.examDate} onChange={(date) => setS("examDate", date)} aria-label="Next exam date" /></label>
          <label className="text-xs sm:col-span-2">Subjects (comma separated)<input className={inp} value={sDraft.subjects} onChange={(e) => setS("subjects", e.target.value)} /></label>
          <label className="text-xs sm:col-span-2">Weak subjects (get longer slots)<input className={inp} value={sDraft.weakSubjects} onChange={(e) => setS("weakSubjects", e.target.value)} /></label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {days.map((d) => (
            <button key={d} type="button" onClick={() => setS("freeDays", sDraft.freeDays.includes(d) ? sDraft.freeDays.filter((x) => x !== d) : [...sDraft.freeDays, d])}
              className={`rounded-full border px-3 py-1 ${sDraft.freeDays.includes(d) ? "bg-[var(--color-primary)] text-white" : ""}`}>{d}{sDraft.freeDays.includes(d) ? " (off)" : ""}</button>
          ))}
        </div>
        <button type="button" className={saveBtn} onClick={() => { update({ schedule: sDraft }); setNote("Schedule saved."); }}>Save schedule</button>
      </Card>

      {note && <p role="status" className="text-xs">{note}</p>}
      <Card className="p-5">
        <h2 className="text-base font-semibold">Documents gallery</h2>
        <p className="text-xs opacity-70">Results, certificates, photos. Stored on this device. Max 1.5 MB each.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {["Certificate", "Result", "Skill proof", "Photo", "Other"].map((c) => (
            <label key={c} className="flex cursor-pointer items-center gap-1 rounded-lg border px-3 py-1.5 text-xs"><ImagePlus size={13} />{c}
              <input type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => { addFiles(e.target.files, c); e.target.value = ""; }} /></label>
          ))}
        </div>
        <AttachFiles category="gallery" label="Save to your account (available on any device)" />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {gallery.map((g) => (
            <div key={g.id} className="rounded-xl border p-2 text-xs">
              {g.dataUrl.startsWith("data:image") ? <img src={g.dataUrl} alt={g.name} className="h-24 w-full rounded-lg object-cover" /> : <div className="flex h-24 items-center justify-center rounded-lg bg-slate-100">PDF</div>}
              <p className="mt-1 truncate">{g.name}</p><p className="opacity-60">{g.category}</p>
              <div className="mt-1 flex gap-3"><a href={g.dataUrl} download={g.name} className="underline">Download</a>
                <button onClick={() => update({ gallery: gallery.filter((x) => x.id !== g.id) })}><Trash2 size={12} /></button></div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
