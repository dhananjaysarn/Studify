import { ExternalLink } from "lucide-react";
import { useState } from "react";
import Card from "./Card";
import { useAppContext } from "../context/AppContext";
import { useStudyProfile } from "../store/studyProfile";
import { PLATFORMS, cleanUrl, urlMatchesPlatform } from "../utils/platforms";

export default function ProfilePlatforms() {
  const { profile, update } = useStudyProfile();
  const { updateStudent } = useAppContext();
  const [err, setErr] = useState<Record<string, string>>({});

  function save(id: string, raw: string) {
    const links = { ...profile.links };
    if (!raw.trim()) { delete links[id]; update({ links }); setErr({ ...err, [id]: "" }); return; }
    const url = cleanUrl(raw);
    if (!url || !urlMatchesPlatform(id, url)) { setErr({ ...err, [id]: `Enter a valid ${PLATFORMS.find((p) => p.id === id)?.label} link` }); return; }
    links[id] = url; update({ links }); setErr({ ...err, [id]: "" });
    if (id === "github" || id === "linkedin") void updateStudent({ [id]: url });
  }

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold">Connected platforms</h2>
      <p className="text-xs opacity-70">Add your public profile links. They show on your profile and the AI can see them. Studify only stores the links, never your passwords.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {PLATFORMS.map((p) => (
          <div key={p.id}>
            <label className="text-xs">{p.label}
              <input defaultValue={profile.links[p.id] ?? ""} placeholder={p.placeholder} onBlur={(e) => save(p.id, e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm" /></label>
            {err[p.id] && <p className="text-[11px] text-red-500">{err[p.id]}</p>}
          </div>))}
      </div>
      {Object.keys(profile.links).length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">{PLATFORMS.filter((p) => profile.links[p.id]).map((p) => (
          <a key={p.id} href={profile.links[p.id]} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full border px-3 py-1 text-xs"><ExternalLink size={11} />{p.label}</a>))}</div>)}
    </Card>
  );
}
