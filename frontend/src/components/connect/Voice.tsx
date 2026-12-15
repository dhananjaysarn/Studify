import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../services/api";

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Plays a voice note. The audio is only downloaded when someone presses play, so a long chat stays light. */
export function VoicePlayer({ url, seconds, mine, onError }: { url: string; seconds: number; mine: boolean; onError: (e: unknown) => void }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const objectUrl = useRef("");
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pos, setPos] = useState(0);
  useEffect(() => () => { audio.current?.pause(); if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); }, []);

  async function toggle() {
    if (busy) return;
    if (!audio.current) {
      setBusy(true);
      try {
        objectUrl.current = URL.createObjectURL(await api.blob(url));
        const a = new Audio(objectUrl.current);
        a.ontimeupdate = () => setPos(a.currentTime);
        a.onended = () => { setPlaying(false); setPos(0); };
        a.onpause = () => setPlaying(false);
        a.onplay = () => setPlaying(true);
        audio.current = a;
      } catch (e) { onError(e); setBusy(false); return; }
      setBusy(false);
    }
    if (audio.current.paused) await audio.current.play().catch(onError); else audio.current.pause();
  }
  const total = Math.max(seconds, 1);
  return (
    <div className="flex w-56 max-w-full items-center gap-2.5 py-1" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => void toggle()} aria-label={playing ? "Pause voice note" : "Play voice note"} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${mine ? "bg-white/25" : "bg-[var(--color-primary)] text-white"}`}>
        {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
      </button>
      <div className="min-w-0 flex-1">
        <div className={`h-1.5 overflow-hidden rounded-full ${mine ? "bg-white/30" : "bg-black/10"}`} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.round(pos)}><div className={`h-full rounded-full transition-all ${mine ? "bg-white" : "bg-[var(--color-primary)]"}`} style={{ width: `${Math.min(100, (pos / total) * 100)}%` }} /></div>
        <p className="mt-1 text-[10px] opacity-70">{playing || pos ? mmss(pos) : "🎤"} / {mmss(seconds)}</p>
      </div>
    </div>
  );
}

const MAX_SECONDS = 240;

/** Records from the microphone. Resolves the file when `finish()` is called, or nothing when `cancel()` is called. */
export function useVoiceRecorder(onDone: (file: File, seconds: number) => void, onError: (e: unknown) => void) {
  const [on, setOn] = useState(false);
  const [secs, setSecs] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef(0);
  const keep = useRef(true);
  const supported = typeof window !== "undefined" && "MediaRecorder" in window && Boolean(navigator.mediaDevices?.getUserMedia);

  useEffect(() => () => { window.clearInterval(timer.current); keep.current = false; if (rec.current?.state === "recording") rec.current.stop(); }, []);

  async function start() {
    if (on) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      chunks.current = []; keep.current = true;
      r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        window.clearInterval(timer.current); setOn(false);
        const mime = r.mimeType || type || "audio/webm";
        const ext = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
        const took = Math.round((Date.now() - began) / 1000);
        if (keep.current && chunks.current.length) onDone(new File(chunks.current, `voice.${ext}`, { type: mime }), Math.max(1, took));
      };
      const began = Date.now();
      r.start(); rec.current = r; setOn(true); setSecs(0);
      timer.current = window.setInterval(() => { const s = Math.round((Date.now() - began) / 1000); setSecs(s); if (s >= MAX_SECONDS) r.stop(); }, 500);
    } catch { onError(new Error("Microphone access was blocked. Allow the microphone for this site in your browser settings to send voice notes.")); }
  }
  const finish = () => { keep.current = true; if (rec.current?.state === "recording") rec.current.stop(); };
  const cancel = () => { keep.current = false; if (rec.current?.state === "recording") rec.current.stop(); };
  return { on, secs, start, finish, cancel, supported };
}
