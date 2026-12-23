export type Term = { score: string; credits: string };

/** Credit-weighted average of SGPA or percentage rows. Empty credits count as 1. */
export function weightedAverage(rows: Term[]): number | null {
  let total = 0, weight = 0;
  for (const r of rows) {
    const score = Number(r.score), credits = r.credits.trim() ? Number(r.credits) : 1;
    if (!r.score.trim() || !(score >= 0 && score <= 100) || !(credits > 0)) continue;
    total += score * credits;
    weight += credits;
  }
  return weight ? Math.round((total / weight) * 100) / 100 : null;
}

export function daysLeft(date: string, today = new Date()): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
}
