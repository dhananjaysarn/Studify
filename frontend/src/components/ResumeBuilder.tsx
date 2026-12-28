import { useMemo, useState, useEffect } from "react";
import { api } from "../services/api";
import { useAppContext } from "../context/AppContext";
import { runAiTask } from "../services/aiTools";
import { useStudyProfile } from "../store/studyProfile";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
const inp = "w-full rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";

export default function ResumeBuilder() {
  const { student, skills, projects, certifications } = useAppContext();
  const { profile } = useStudyProfile();
  const [f, setF] = useState({ name: student.name, email: student.email, phone: student.phone, location: student.location, role: student.targetRole,
    summary: student.about, education: `${student.course}${student.college ? `, ${student.college}` : ""}${student.semester ? ` (${student.semester})` : ""}`.replace(/^, /, ""), achievements: "" });
  // The profile can arrive after this form opens (direct link or refresh), so fill any still-empty field then.
  useEffect(() => {
    setF((x) => ({ ...x,
      name: x.name || student.name || "", email: x.email || student.email || "", phone: x.phone || student.phone || "",
      location: x.location || student.location || "", role: x.role || student.targetRole || "", summary: x.summary || student.about || "",
      education: x.education || [student.course, student.college].filter(Boolean).join(", "),
    }));
  }, [student]);
  const [show, setShow] = useState({ skills: true, projects: true, certs: true, links: true });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    api.get<{ data: { resume?: Record<string, string> } }>("/toolkit/profile/").then((r) => { const saved = r?.data?.resume; if (saved) setF((x) => ({ ...x, ...saved })); }).catch(() => undefined);
  }, []);
  async function save() {
    try { await api.put("/toolkit/profile/", { resume: f }); setMsg("Saved to your account."); }
    catch { setMsg("Could not save. Check your connection and try again."); }
  }
  const links = useMemo(() => [student.github && ["GitHub", student.github], student.linkedin && ["LinkedIn", student.linkedin], student.portfolio && ["Portfolio", student.portfolio],
    ...Object.entries(profile.links).filter(([k]) => !["github", "linkedin"].includes(k)).map(([k, v]) => [k[0].toUpperCase() + k.slice(1), v])].filter(Boolean) as [string, string][], [student, profile.links]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const safeUrl = (u: string) => /^https?:\/\//i.test(u) ? u : "";
  const skillNames = skills.map((s) => s.name);
  const missing = [!f.name && "name", !f.email && "email", !f.summary && "summary", !f.education && "education"].filter(Boolean);

  async function improve() {
    setBusy(true); setMsg("");
    try {
      const r = await runAiTask<{ answer?: string }>("assist", { text: `Rewrite this resume summary in 2-3 confident, honest sentences for a ${f.role || "student"} role. Use only facts given, invent nothing. Summary: ${f.summary || "(empty: write one from my skills: " + skillNames.join(", ") + ")"}` }, profile, { page: "career", page_data: {}, history: [], format: "short" });
      if (r.answer) setF((x) => ({ ...x, summary: r.answer! }));
    } catch (e) { setMsg(e instanceof Error ? e.message : "Couldn't reach the AI."); }
    setBusy(false);
  }

  function resumeHtml() {
    const li = (a: string[]) => a.map((x) => `<li>${esc(x)}</li>`).join("");
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(f.name)} - Resume</title><style>
      body{font:11pt/1.45 Calibri,Arial,sans-serif;color:#111;margin:0;padding:28px 36px}h1{font-size:22pt;margin:0}h2{font-size:11pt;letter-spacing:.08em;text-transform:uppercase;border-bottom:1.5px solid #333;padding-bottom:2px;margin:16px 0 6px}
      .c{color:#444;font-size:10pt;margin-top:4px}ul{margin:4px 0 0 18px;padding:0}li{margin:2px 0}.r{display:flex;justify-content:space-between}.s{color:#444}@page{margin:12mm}</style></head><body>
      <h1>${esc(f.name)}</h1>${f.role ? `<div class="s">${esc(f.role)}</div>` : ""}
      <div class="c">${[f.email, f.phone, f.location].filter(Boolean).map(esc).join(" | ")}</div>
      ${show.links && links.length ? `<div class="c">${links.map(([l, u]) => safeUrl(u) ? `${esc(l)}: ${esc(u)}` : "").filter(Boolean).join(" | ")}</div>` : ""}
      ${f.summary ? `<h2>Summary</h2><div>${esc(f.summary)}</div>` : ""}
      ${f.education ? `<h2>Education</h2><div>${esc(f.education)}</div>` : ""}
      ${show.skills && skillNames.length ? `<h2>Skills</h2><div>${esc(skillNames.join(", "))}</div>` : ""}
      ${show.projects && projects.length ? `<h2>Projects</h2>${projects.map((p) => `<div><div class="r"><strong>${esc(p.name)}</strong><span class="s">${esc((p.technologies ?? []).join(", "))}</span></div>${p.description ? `<div>${esc(p.description)}</div>` : ""}${(p.links ?? []).filter((l) => safeUrl(l.url)).map((l) => `<div class="s">${esc(l.label)}: ${esc(l.url)}</div>`).join("")}</div>`).join("")}` : ""}
      ${show.certs && certifications.filter((c) => c.status === "Completed").length ? `<h2>Certifications</h2><ul>${li(certifications.filter((c) => c.status === "Completed").map((c) => `${c.name}${c.issuer ? `, ${c.issuer}` : ""}${c.date ? ` (${c.date.slice(0, 4)})` : ""}`))}</ul>` : ""}
      ${f.achievements.trim() ? `<h2>Achievements</h2><ul>${li(f.achievements.split("\n").map((x) => x.trim()).filter(Boolean))}</ul>` : ""}
      </body></html>`;
    return html;
  }

  function printResume() {
    const frame = document.createElement("iframe"); // a hidden frame works where pop-ups are blocked
    frame.style.cssText = "position:fixed;width:0;height:0;border:0";
    frame.onload = () => { frame.contentWindow?.focus(); frame.contentWindow?.print(); window.setTimeout(() => frame.remove(), 60000); };
    frame.srcdoc = resumeHtml();
    document.body.appendChild(frame);
  }

  function downloadWord() {
    const url = URL.createObjectURL(new Blob(["\ufeff", resumeHtml()], { type: "application/msword" }));
    Object.assign(document.createElement("a"), { href: url, download: `${(f.name || "resume").replace(/[^\w-]+/g, "_")}_resume.doc` }).click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg("Word file downloaded.");
  }

  return (
    <section className="space-y-4">
      <p className="text-xs opacity-70">Built from your Profile: skills, projects and certificates are included automatically. Edit anything here, then Download as PDF (choose "Save as PDF" in the print window). Single-column and plain, so applicant-tracking systems can read it.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <input className={inp} placeholder="Full name" value={f.name} onChange={set("name")} /><input className={inp} placeholder="Target role" value={f.role} onChange={set("role")} />
        <input className={inp} placeholder="Email" value={f.email} onChange={set("email")} /><input className={inp} placeholder="Phone" value={f.phone} onChange={set("phone")} />
        <input className={`${inp} sm:col-span-2`} placeholder="Location" value={f.location} onChange={set("location")} />
        <input className={`${inp} sm:col-span-2`} placeholder="Education (course, college, year)" value={f.education} onChange={set("education")} />
        <textarea className={`${inp} sm:col-span-2`} rows={3} placeholder="Professional summary" value={f.summary} onChange={set("summary")} />
        <textarea className={`${inp} sm:col-span-2`} rows={3} placeholder="Achievements (one per line): ranks, hackathons, leadership" value={f.achievements} onChange={set("achievements")} />
      </div>
      <div className="flex flex-wrap gap-3 text-xs">{(Object.keys(show) as (keyof typeof show)[]).map((k) => (
        <label key={k} className="flex items-center gap-1 capitalize"><input type="checkbox" checked={show[k]} onChange={() => setShow({ ...show, [k]: !show[k] })} />{k === "certs" ? "Certifications" : k}</label>))}</div>
      <p className="text-xs">{skillNames.length} skills · {projects.length} projects · {certifications.filter((c) => c.status === "Completed").length} certificates will be included.{missing.length > 0 && <span className="text-amber-600"> Missing: {missing.join(", ")}.</span>}</p>
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={improve} className="rounded-lg border px-4 py-2 text-sm">{busy ? "Writing…" : "Improve my summary with AI"}</button>
        <button disabled={!f.name} onClick={printResume} className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm text-white">Download as PDF</button>
        <button disabled={!f.name} onClick={downloadWord} className="rounded-lg border px-4 py-2 text-sm">Download Word file</button>
        <button onClick={save} className="rounded-lg border px-4 py-2 text-sm">Save resume</button></div>
      {msg && <p role="alert" className="text-xs font-semibold">{msg}</p>}
    </section>
  );
}
