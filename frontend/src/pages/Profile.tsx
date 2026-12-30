import { Award, BriefcaseBusiness, Copy, Edit3, GraduationCap, LogOut, Mail, MapPin, Phone, Settings, Trash2, UserCheck } from "lucide-react";


import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Modal from "../components/Modal";
import { Badge, Button, ProgressBar } from "../components/ui";
import MfaSettings from "../components/MfaSettings";
import DeleteAccount from "../components/DeleteAccount";
import ProfilePlatforms from "../components/ProfilePlatforms";
import { Link as ProjectsLink } from "react-router-dom";
import { detectPlatform } from "../utils/platforms";
import ProfileCredentials from "../components/ProfileCredentials";
import ProfileExtras from "../components/ProfileExtras";
import AttachFiles from "../components/AttachFiles";
import { useAppContext } from "../context/AppContext";
import ThemedDateTimePicker from "../components/ui/ThemedDateTimePicker";

export default function Profile() {
  const navigate = useNavigate();
  const { student, career, skills, deleteSkill, projects, deleteProject, certifications, deleteCertification, updateStudent, updateCareer, openSettings, logout, showToast } = useAppContext();
  const [editOpen, setEditOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [draft, setDraft] = useState({ ...student, targetRole: career.role, about: student.about });

  const [acad, setAcad] = useState({ course: student.course, level: student.level, semester: student.semester, college: student.college });
  const [car, setCar] = useState({ role: career.role, careerGoal: career.careerGoal, targetDate: career.targetDate });
  useEffect(() => { setAcad({ course: student.course, level: student.level, semester: student.semester, college: student.college }); }, [student.course, student.level, student.semester, student.college]);
  useEffect(() => { setCar({ role: career.role, careerGoal: career.careerGoal, targetDate: career.targetDate }); }, [career.role, career.careerGoal, career.targetDate]);
  const field = "mt-1 w-full rounded-lg border border-[var(--color-border)] bg-transparent px-2.5 py-1.5 text-sm";

  async function saveProfile() {
    if (profileSaving) return;
    setProfileSaving(true);
    try {
      const [studentSaved, careerSaved] = await Promise.all([
        updateStudent({ name: draft.name, email: draft.email, phone: draft.phone, location: draft.location, about: draft.about, linkedin: draft.linkedin, github: draft.github, portfolio: draft.portfolio }),
        updateCareer({ role: draft.targetRole }),
      ]);
      if (studentSaved && careerSaved) setEditOpen(false);
    } finally {
      setProfileSaving(false);
    }
  }

  async function copyPersonalId() {
    if (!student.personalId) return;
    try {
      await navigator.clipboard.writeText(student.personalId);
      showToast("Studify ID copied. Share it with classmates to connect.");
    } catch {
      showToast("Couldn't copy the ID. Select and copy it manually.");
    }
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">Profile</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--color-text)]">Your Profile</h1>
        <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">Keep your personal, academic, skills and career information updated.</p>
      </section>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-2xl font-semibold text-[var(--color-primary)]">{student.name[0]}</div>
          <div className="flex-1">
            <div className="flex flex-col justify-between gap-3 sm:flex-row">
              <div>
                <h2 className="text-xl font-semibold text-[var(--color-text)]">{student.name}</h2>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{student.level} {student.course} Student · Semester {student.semester}</p>
              </div>
              <Button variant="secondary" onClick={() => { setDraft({ ...student, targetRole: career.role, about: student.about }); setEditOpen(true); }}><Edit3 size={15} />Edit Profile</Button>
            </div>
            {student.about ? <p className="mt-3 whitespace-pre-line text-sm text-[var(--color-text-secondary)]">{student.about}</p> : null}
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]"><Mail size={14} />{student.email}</span>
              <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]"><Phone size={14} />{student.phone}</span>
              <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]"><MapPin size={14} />{student.location}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--color-text-muted)]">Your Studify ID</span>
              {student.personalId ? (
                <code className="rounded-md bg-slate-50 px-2 py-1 font-semibold text-[var(--color-text)]">{student.personalId}</code>
              ) : (
                <span role="status" className="text-amber-700">Could not load right now. Reload the page; if it is still missing, contact support.</span>
              )}
              {student.personalId && (
                <button type="button" onClick={() => void copyPersonalId()} className="inline-flex items-center gap-1 text-[var(--color-primary)] hover:underline">
                  <Copy size={13} />Copy to connect
                </button>
              )}
            </div>
            <div className="mt-3"><ProgressBar value={student.profileCompleteness} /><p className="mt-1 text-xs text-[var(--color-text-muted)]">Profile {student.profileCompleteness}% complete</p></div>
          </div>
        </div>
      </Card>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[var(--color-primary)]"><GraduationCap size={18} /></div>
            <div><p className="text-xs text-[var(--color-text-muted)]">ACADEMIC</p><h2 className="text-base font-semibold text-[var(--color-text)]">Academic Information</h2></div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {([["course", "Course"], ["level", "Level"], ["semester", "Semester"], ["college", "College"]] as const).map(([k, label]) => (
              <label key={k} className="text-[11px] text-[var(--color-text-muted)]">{label}
                <input className={field} value={acad[k]} onChange={(e) => setAcad({ ...acad, [k]: e.target.value })} /></label>
            ))}
          </div>
          <Button className="mt-3" onClick={() => void updateStudent(acad)}>Save academic info</Button>
          <AttachFiles category="academic" label="Marksheets & academic documents" />
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><BriefcaseBusiness size={18} /></div>
            <div><p className="text-xs text-[var(--color-text-muted)]">CAREER</p><h2 className="text-base font-semibold text-[var(--color-text)]">Career Profile</h2></div>
          </div>
          <div className="mt-4 space-y-3">
            <label className="block text-[11px] text-[var(--color-text-muted)]">Target role
              <input className={field} value={car.role} onChange={(e) => setCar({ ...car, role: e.target.value })} /></label>
            <label className="block text-[11px] text-[var(--color-text-muted)]">Career goal
              <textarea className={`${field} min-h-14`} value={car.careerGoal} onChange={(e) => setCar({ ...car, careerGoal: e.target.value })} /></label>
            <label className="block text-[11px] text-[var(--color-text-muted)]">Target date
              <ThemedDateTimePicker type="date" value={car.targetDate} onChange={(targetDate) => setCar({ ...car, targetDate })} aria-label="Target date" /></label>
            <p className="text-xs text-[var(--color-text-muted)]">Readiness: {career.readiness}%</p>
          </div>
          <Button className="mt-3" onClick={() => void updateCareer(car)}>Save career profile</Button>
          <AttachFiles category="career" label="Resume & career documents" />
        </Card>
      </section>

      <details className="space-y-5">
        <summary className="cursor-pointer rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-sm font-semibold">Security and account</summary>
      <MfaSettings />
      <ProjectsLink to="/build" className="block rounded-2xl border border-[var(--color-border)] p-4 text-sm font-semibold text-[var(--color-primary)]">My projects are in Build →</ProjectsLink>
      <DeleteAccount />
      </details>
      <details className="space-y-5">
        <summary className="cursor-pointer rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-sm font-semibold">Skills, projects and certificates</summary>
      <ProfilePlatforms />
      <ProfileCredentials />
      <ProjectsLink to="/learn?tab=toolkit" className="block rounded-2xl border border-[var(--color-border)] p-4 text-sm font-semibold text-[var(--color-primary)]">Attendance is in Learn → Toolkit →</ProjectsLink>
      <ProfileExtras />

      <Card className="p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Award size={18} /></div>
          <div><p className="text-xs text-[var(--color-text-muted)]">SKILLS</p><h2 className="text-base font-semibold text-[var(--color-text)]">Technical Skills</h2></div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {skills.map((skill) => (
            <span key={skill.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-[var(--color-text-secondary)]">
              {skill.name} · {skill.progress}%
              <button type="button" aria-label={`Delete ${skill.name}`} onClick={() => { if (confirm(`Delete ${skill.name}?`)) void deleteSkill(skill.id); }} className="text-[var(--color-text-muted)] hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">
                <Trash2 size={12} />
              </button>
            </span>
          ))}
          {skills.length === 0 && <p className="text-xs text-[var(--color-text-muted)]">No skills yet. Add one in "Skills & certificates" above.</p>}
        </div>
        <AttachFiles category="skill-proof" label="Skill proofs (certificates, screenshots, work samples)" />
      </Card>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-3"><BriefcaseBusiness size={18} className="text-[var(--color-primary)]" /><div><p className="text-xs text-[var(--color-text-muted)]">PROJECTS</p><h2 className="text-base font-semibold text-[var(--color-text)]">Portfolio</h2></div></div>
          <div className="mt-5 space-y-3">
            {projects.length === 0 && <p className="text-xs text-[var(--color-text-muted)]">No projects yet. Add one above or import from GitHub.</p>}
            {projects.map((project) => (
              <div key={project.id} className="rounded-xl bg-slate-50 p-3">
                <p className="text-sm font-medium text-[var(--color-text)]">{project.name}</p>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">{project.description} · {project.status}</p>
                {project.technologies?.length > 0 && <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">{project.technologies.join(" · ")}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {project.links?.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full border px-2.5 py-0.5 text-[11px]">{l.label || detectPlatform(l.url)} ↗</a>)}
                  <button type="button" onClick={() => { if (confirm(`Delete ${project.name}?`)) void deleteProject(project.id); }} className="ml-auto text-[11px] text-red-500">Delete</button>
                </div>
                <ProgressBar value={project.progress} />
              </div>
            ))}
          </div>
          <AttachFiles category="project" label="Project files (report, screenshots, zip)" />
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3"><Award size={18} className="text-amber-500" /><div><p className="text-xs text-[var(--color-text-muted)]">CERTIFICATIONS</p><h2 className="text-base font-semibold text-[var(--color-text)]">Credentials</h2></div></div>
          <div className="mt-5 space-y-3">
            {certifications.map((cert) => (
              <div key={cert.id} className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[var(--color-text)]">{cert.name}</p>
                  <div className="flex items-center gap-2">
                    <Badge tone={cert.status === "Completed" ? "emerald" : "amber"}>{cert.status}</Badge>
                    <button type="button" aria-label={`Delete ${cert.name}`} onClick={() => { if (confirm(`Delete ${cert.name}?`)) void deleteCertification(cert.id); }} className="text-[var(--color-text-muted)] hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">{cert.issuer}{cert.date ? ` · ${cert.date}` : ""}</p>
              </div>
            ))}
            {certifications.length === 0 && <p className="text-xs text-[var(--color-text-muted)]">No certificates yet.</p>}
          </div>
          <AttachFiles category="certificate" label="Certificate files" />
        </Card>
      </section>

      </details>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="flex items-center gap-3 p-5">
          <Settings size={18} className="text-[var(--color-text-secondary)]" />
          <div><h2 className="text-sm font-semibold text-[var(--color-text)]">Profile & Preferences</h2><p className="mt-1 text-xs text-[var(--color-text-secondary)]">Manage notifications, privacy, appearance and account preferences.</p></div>
          <button type="button" onClick={openSettings} className="ml-auto text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)]">Manage</button>
        </Card>

        <Card className="flex items-center justify-between p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <UserCheck size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--color-text)]">Account Status</h2>
                <Badge tone="emerald">Active</Badge>
              </div>
              <p className="mt-1 text-xs text-[var(--color-text-secondary)]">Signed in as {student.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition"
          >
            <LogOut size={13} />
            Log out
          </button>
        </Card>
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Profile">
        <div className="space-y-3">
          {[
            { key: "name", label: "Full name" },
            { key: "email", label: "Email" },
            { key: "phone", label: "Phone" },
            { key: "location", label: "Location" },
            { key: "targetRole", label: "Target role" },
            { key: "linkedin", label: "LinkedIn URL" },
            { key: "github", label: "GitHub URL" },
            { key: "portfolio", label: "Portfolio URL" },
          ].map(({ key, label }) => (
            <div key={key}>
              <label className="mb-1 block text-xs text-[var(--color-text-secondary)]">{label}</label>
              <input
                value={String((draft as unknown as Record<string, unknown>)[key] ?? "")}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                readOnly={key === "email"}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {key === "email" && <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">Email addresses can’t be changed here.</p>}
            </div>
          ))}
          <div><label className="mb-1 block text-xs text-[var(--color-text-secondary)]">About</label><textarea value={draft.about} onChange={(e) => setDraft({ ...draft, about: e.target.value })} className="min-h-20 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" /></div>
          <Button onClick={() => void saveProfile()} disabled={profileSaving}>{profileSaving ? "Saving..." : "Save profile"}</Button>
        </div>
      </Modal>
    </div>
  );
}
