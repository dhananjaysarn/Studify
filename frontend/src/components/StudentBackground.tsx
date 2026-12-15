import {
  Atom, BookOpen, Brain, Calculator, Code2, FlaskConical, Globe2, GraduationCap, Lightbulb, Microscope, NotebookPen, Pencil, Rocket,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAppContext } from "../context/AppContext";

/** x = % from left, dur = seconds to rise, d = start offset (negative so the screen is already busy), s = size, o = opacity */
const ICONS = [
  { I: BookOpen, x: 6, dur: 62, d: -8, s: 30, o: 0.16 }, { I: Pencil, x: 17, dur: 74, d: -40, s: 26, o: 0.14 },
  { I: GraduationCap, x: 28, dur: 80, d: -22, s: 34, o: 0.15 }, { I: Lightbulb, x: 39, dur: 68, d: -55, s: 28, o: 0.16 },
  { I: Atom, x: 50, dur: 90, d: -12, s: 36, o: 0.13 }, { I: Calculator, x: 61, dur: 72, d: -35, s: 26, o: 0.14 },
  { I: FlaskConical, x: 72, dur: 84, d: -60, s: 30, o: 0.15 }, { I: Code2, x: 83, dur: 66, d: -18, s: 30, o: 0.16 },
  { I: Brain, x: 92, dur: 78, d: -48, s: 32, o: 0.14 }, { I: Globe2, x: 12, dur: 88, d: -70, s: 28, o: 0.12 },
  { I: Rocket, x: 56, dur: 70, d: -28, s: 28, o: 0.14 }, { I: Microscope, x: 34, dur: 96, d: -5, s: 30, o: 0.12 },
  { I: NotebookPen, x: 78, dur: 76, d: -66, s: 28, o: 0.13 },
];
const GLYPHS = [
  { t: "E = mc²", x: 22, dur: 86, d: -30 }, { t: "∑ n²", x: 45, dur: 94, d: -62 }, { t: "π ≈ 3.14", x: 67, dur: 82, d: -14 },
  { t: "</>", x: 88, dur: 70, d: -44 }, { t: "H₂O", x: 3, dur: 92, d: -52 }, { t: "f(x)", x: 33, dur: 78, d: -76 },
];

function phase(h: number) { return h >= 5 && h < 11 ? "morning" : h < 17 && h >= 11 ? "day" : h >= 17 && h < 21 ? "evening" : "night"; }

/**
 * Calm "live" study background for signed-in pages only: books, atoms and formulas drift slowly upward,
 * and the glow changes with the student's time of day. Pure CSS transforms, so it stays light on phones.
 */
export default function StudentBackground() {
  const { settings } = useAppContext();
  const [p, setP] = useState(() => phase(new Date().getHours()));
  useEffect(() => { const t = window.setInterval(() => setP(phase(new Date().getHours())), 60_000); return () => window.clearInterval(t); }, []);
  const still = settings.reducedMotion;
  return (
    <div className="sbg" data-phase={p} data-still={still ? "true" : "false"} aria-hidden="true">
      <div className="sbg-wash" />
      {ICONS.map(({ I, x, dur, d, s, o }, k) => (
        <span key={k} className="sbg-item" style={{ ["--x" as string]: `${x}%`, ["--dur" as string]: `${dur}s`, ["--d" as string]: `${d}s`, ["--o" as string]: o, ["--y" as string]: `${(k * 37) % 85 + 5}%`, ["--dx" as string]: `${k % 2 ? 40 : -40}px`, ["--r1" as string]: `${k % 2 ? 24 : -24}deg` }}>
          <I size={s} strokeWidth={1.5} />
        </span>
      ))}
      {GLYPHS.map((g, k) => (
        <span key={g.t} className="sbg-item sbg-glyph" style={{ ["--x" as string]: `${g.x}%`, ["--dur" as string]: `${g.dur}s`, ["--d" as string]: `${g.d}s`, ["--o" as string]: 0.15, ["--y" as string]: `${(k * 53) % 80 + 8}%`, ["--dx" as string]: "30px", ["--r1" as string]: "-8deg" }}>{g.t}</span>
      ))}
    </div>
  );
}
