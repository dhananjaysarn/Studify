import { useEffect, useRef, useState } from "react";
import { useAppContext } from "../context/AppContext";
import { api } from "../services/api";
import { askAI } from "./PageAICard";
import { daysLeft, weightedAverage, type Term } from "../utils/studentTools";

const box = "rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3";
const input = "w-full min-w-0 rounded-lg border border-[var(--color-border)] bg-transparent px-3 py-2 text-sm";
const button = "rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs font-medium";

/** Saved to the student's account, with a per-account copy on the device for slow or offline moments. */
function useSynced<T>(key: "cgpa" | "dues", initial: T) {
  const { student } = useAppContext();
  const local = `studify_${key}_v2:${student?.email ?? ""}`;
  const [value, setValue] = useState<T>(() => {
    try { return JSON.parse(localStorage.getItem(local) ?? "null") ?? initial; } catch { return initial; }
  });
  const edited = useRef(false);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    api.get<{ data: Record<string, unknown> }>("/toolkit/profile/")
      .then((r) => { if (!edited.current && r?.data?.[key]) setValue(r.data[key] as T); })
      .catch(() => setOffline(true));
  }, [key]);
  const save = (next: T) => {
    edited.current = true;
    setValue(next);
    try { localStorage.setItem(local, JSON.stringify(next)); } catch { /* storage blocked */ }
    api.put("/toolkit/profile/", { [key]: next }).then(() => setOffline(false)).catch(() => setOffline(true));
  };
  return [value, save, offline] as const;
}

function addToCalendar(title: string, date: string) {
  const day = date.replaceAll("-", "");
  const safe = title.replace(/[\\;,]/g, "\\$&");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Studify//EN", "BEGIN:VEVENT", `UID:${day}-${Date.now()}@studify`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${day}`, `SUMMARY:${safe}`, "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${safe}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "reminder.ics" });
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const NOTE_KINDS = [
  { label: "Detailed notes", format: "auto", q: (t: string) => `Write detailed exam notes on "${t}": definition, key points, diagram in text, example and a short recap.` },
  { label: "Important questions", format: "auto", q: (t: string) => `List important exam questions on "${t}" with model answers.` },
  { label: "Quick revision", format: "flash_notes", q: (t: string) => `Give me quick revision notes on "${t}".` },
  { label: "Quiz me", format: "quiz", q: (t: string) => `Quiz me on "${t}".` },
];

export function NotesMaker() {
  const [topic, setTopic] = useState("");
  return (
    <section className={box}>
      <h2 className="text-sm font-semibold">📝 Notes maker</h2>
      <input className={input} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Subject and topic (e.g. DBMS normalization)" />
      <div className="flex flex-wrap gap-2">
        {NOTE_KINDS.map((k) => (
          <button key={k.label} className={`${button} disabled:opacity-40`} disabled={!topic.trim()} onClick={() => askAI(k.q(topic.trim()), k.format)}>{k.label}</button>
        ))}
      </div>
      <p className="text-xs opacity-60">Made by AI. Check important points with your textbook.</p>
    </section>
  );
}

export function CgpaCalculator() {
  const [rows, setRows, offline] = useSynced<Term[]>("cgpa", [{ score: "", credits: "" }, { score: "", credits: "" }]);
  const result = weightedAverage(rows);
  const edit = (i: number, patch: Partial<Term>) => setRows(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));
  return (
    <section className={box}>
      <h2 className="text-sm font-semibold">🎓 CGPA / percentage calculator</h2>
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2">
          <input className={input} inputMode="decimal" aria-label={`Semester ${i + 1} SGPA or percentage`} placeholder={`Sem ${i + 1} SGPA or %`} value={r.score} onChange={(e) => edit(i, { score: e.target.value })} />
          <input className={input} inputMode="decimal" aria-label={`Semester ${i + 1} credits`} placeholder="Credits (optional)" value={r.credits} onChange={(e) => edit(i, { credits: e.target.value })} />
        </div>
      ))}
      <div className="flex items-center gap-3">
        <button className={button} onClick={() => setRows([...rows, { score: "", credits: "" }])}>Add semester</button>
        <p className="text-sm">Overall: <strong>{result ?? "-"}</strong></p>
      </div>
      <p className="text-xs opacity-60">{offline ? "Not synced. Saved on this device. " : ""}Colleges use different rules. Confirm with your official marksheet.</p>
    </section>
  );
}

type Due = { id: number; title: string; date: string };

export function DueReminders() {
  const [items, setItems, offline] = useSynced<Due[]>("dues", []);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const add = () => {
    setItems([...items, { id: Date.now(), title: title.trim(), date }].sort((a, b) => a.date.localeCompare(b.date)));
    setTitle(""); setDate("");
  };
  return (
    <section className={box}>
      <h2 className="text-sm font-semibold">⏰ Fees and due dates</h2>
      <div className="flex flex-wrap gap-2">
        <input className={`${input} flex-1 basis-40`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Exam fee, library book, form" />
        <input className={`${input} flex-1 basis-32`} type="date" aria-label="Due date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button className={`${button} disabled:opacity-40`} disabled={!title.trim() || !date} onClick={add}>Add</button>
      </div>
      {items.map((d) => {
        const n = daysLeft(d.date);
        return (
          <div key={d.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 basis-32">{d.title}</span>
            <span className={`text-xs ${n <= 3 ? "font-semibold text-red-600" : "opacity-60"}`}>{n < 0 ? "Overdue" : n === 0 ? "Today" : `${n} days left`}</span>
            <button className={button} onClick={() => addToCalendar(d.title, d.date)}>Add to calendar</button>
            <button className={button} onClick={() => setItems(items.filter((x) => x.id !== d.id))}>Done</button>
          </div>
        );
      })}
      <p className="text-xs opacity-60">{offline ? "Not synced. Saved on this device. " : "Synced to your account. "}Use “Add to calendar” to get a phone reminder.</p>
    </section>
  );
}
