/* eslint-disable @typescript-eslint/no-explicit-any */
/** Turns any saved/AI JSON (or plain text) into a readable Markdown document. */
export function toMarkdown(d: any, depth = 0): string {
  if (d == null) return "";
  if (typeof d !== "object") return String(d);
  if (Array.isArray(d)) return d.map((x) => `${"  ".repeat(depth)}- ${toMarkdown(x, depth + 1).replace(/\n/g, " ")}`).join("\n");
  return Object.entries(d).map(([k, v]) => `${"#".repeat(Math.min(depth + 2, 4))} ${k.replace(/_/g, " ")}\n${toMarkdown(v, depth + 1)}`).join("\n\n");
}

export function downloadText(filename: string, text: string, type = "text/markdown") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = filename.replace(/[^\w.\-]+/g, "_"); a.click();
  URL.revokeObjectURL(url);
}
