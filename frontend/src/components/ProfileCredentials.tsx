import ThemedSelect from "./ui/ThemedSelect";
import ThemedDateTimePicker from "./ui/ThemedDateTimePicker";
import { Award } from "lucide-react";
import { useState } from "react";
import Card from "./Card";
import { useAppContext } from "../context/AppContext";
import { useStudyProfile } from "../store/studyProfile";
import type { Certification } from "../types";

const inp = "w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm";

export default function ProfileCredentials() {
  const { skills, certifications, addSkill, updateCertifications, showToast } = useAppContext();
  const { profile } = useStudyProfile();
  const [sk, setSk] = useState({ name: "", category: "Technical", level: "Beginner", progress: 20, target: 80 });
  const [ce, setCe] = useState({ name: "", issuer: "", status: "Completed" as Certification["status"], date: "", officialUrl: "" });
  const uploaded = profile.gallery.filter((g) => g.category === "Certificate" || g.category === "Skill proof");

  async function saveSkill() {
    if (!sk.name.trim()) return;
    if (await addSkill({ ...sk, name: sk.name.trim() })) {
      setSk({ ...sk, name: "" });
      showToast("Skill added");
    }
  }

  async function saveCertificate() {
    if (!ce.name.trim()) return;
    const saved = await updateCertifications([...certifications, {
      id: crypto.randomUUID(),
      name: ce.name.trim(),
      issuer: ce.issuer.trim(),
      status: ce.status,
      progress: ce.status === "Completed" ? 100 : ce.status === "In progress" ? 50 : 0,
      date: ce.date || undefined,
      officialUrl: ce.officialUrl || undefined,
      skills: [],
    }]);
    if (saved) {
      setCe({ ...ce, name: "", issuer: "", officialUrl: "" });
      showToast("Certificate added");
    }
  }

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold">Skills & certificates</h2>
      <p className="text-xs opacity-70">Whatever you add here shows in Profile, Grow, Career and Dashboard, and the AI uses it.</p>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium">Add a skill ({skills.length})</p>
          <div className="grid grid-cols-2 gap-2">
            <input className={`${inp} col-span-2`} placeholder="Skill, e.g. React" value={sk.name} onChange={(e) => setSk({ ...sk, name: e.target.value })} />
            <ThemedSelect className={inp} value={sk.level} onChange={(e) => setSk({ ...sk, level: e.target.value })}>{["Beginner", "Intermediate", "Advanced"].map((l) => <option key={l}>{l}</option>)}</ThemedSelect>
            <input className={inp} placeholder="Category" value={sk.category} onChange={(e) => setSk({ ...sk, category: e.target.value })} />
            <label className="text-xs">Current {sk.progress}%<input type="range" className="w-full" value={sk.progress} onChange={(e) => setSk({ ...sk, progress: Number(e.target.value) })} /></label>
            <label className="text-xs">Target {sk.target}%<input type="range" className="w-full" value={sk.target} onChange={(e) => setSk({ ...sk, target: Number(e.target.value) })} /></label>
          </div>
          <button className="mt-2 rounded-lg bg-[var(--color-primary)] px-4 py-1.5 text-sm text-white" onClick={() => void saveSkill()}>Add skill</button>
          {skills.length === 0 && <p className="mt-2 text-xs opacity-70">No skills yet. Add your first one above.</p>}
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Add a certificate ({certifications.length})</p>
          <div className="grid grid-cols-2 gap-2">
            <input className={`${inp} col-span-2`} placeholder="Certificate name" value={ce.name} onChange={(e) => setCe({ ...ce, name: e.target.value })} />
            <input className={inp} placeholder="Issuer" value={ce.issuer} onChange={(e) => setCe({ ...ce, issuer: e.target.value })} />
            <ThemedSelect className={inp} value={ce.status} onChange={(e) => setCe({ ...ce, status: e.target.value as Certification["status"] })}>{["Completed", "In progress", "Planned"].map((l) => <option key={l}>{l}</option>)}</ThemedSelect>
            <ThemedDateTimePicker type="date" value={ce.date} onChange={(date) => setCe({ ...ce, date })} aria-label="Certificate date" />
            <input className={inp} placeholder="Credential URL (optional)" value={ce.officialUrl} onChange={(e) => setCe({ ...ce, officialUrl: e.target.value })} />
          </div>
          <button className="mt-2 rounded-lg bg-[var(--color-primary)] px-4 py-1.5 text-sm text-white" onClick={() => void saveCertificate()}>Add certificate</button>
        </div>
      </div>
      {uploaded.length > 0 && (
        <div className="mt-5"><p className="mb-2 flex items-center gap-1 text-sm font-medium"><Award size={14} />Uploaded certificates & proofs</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{uploaded.map((g) => (
            <a key={g.id} href={g.dataUrl} download={g.name} className="rounded-lg border p-1 text-[10px]">
              {g.dataUrl.startsWith("data:image") ? <img src={g.dataUrl} alt={g.name} className="h-16 w-full rounded object-cover" /> : <div className="flex h-16 items-center justify-center bg-slate-100">PDF</div>}
              <span className="block truncate">{g.name}</span></a>))}</div></div>)}
    </Card>
  );
}
