/** Practice-exam scores the student earned in Exam mode (saved on this device). */
export default function PracticeHistory() {
  let h: { at: string; subject: string; score: number; total: number }[] = [];
  try { h = JSON.parse(localStorage.getItem("studify_exam_attempts") ?? "[]"); } catch { /* ignore */ }
  if (!h.length) return null;
  return (
    <div className="mt-4 rounded-2xl border p-4 text-sm">
      <p className="font-semibold">My practice exams</p>
      {h.slice(-6).reverse().map((x, i) => <p key={i} className="mt-1 text-xs">{new Date(x.at).toLocaleDateString()} · {x.subject}: {x.score}/{x.total} ({x.total ? Math.round((x.score * 100) / x.total) : 0}%)</p>)}
    </div>
  );
}
