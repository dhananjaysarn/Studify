export const PLATFORMS = [
  { id: "github", label: "GitHub", hosts: ["github.com"], placeholder: "https://github.com/username" },
  { id: "gitlab", label: "GitLab", hosts: ["gitlab.com"], placeholder: "https://gitlab.com/username" },
  { id: "replit", label: "Replit", hosts: ["replit.com", "repl.it"], placeholder: "https://replit.com/@username" },
  { id: "discord", label: "Discord", hosts: ["discord.gg", "discord.com"], placeholder: "https://discord.gg/invite-code" },
  { id: "linkedin", label: "LinkedIn", hosts: ["linkedin.com"], placeholder: "https://linkedin.com/in/username" },
  { id: "leetcode", label: "LeetCode", hosts: ["leetcode.com"], placeholder: "https://leetcode.com/u/username" },
  { id: "codeforces", label: "Codeforces", hosts: ["codeforces.com"], placeholder: "https://codeforces.com/profile/username" },
  { id: "kaggle", label: "Kaggle", hosts: ["kaggle.com"], placeholder: "https://kaggle.com/username" },
  { id: "huggingface", label: "Hugging Face", hosts: ["huggingface.co"], placeholder: "https://huggingface.co/username" },
  { id: "codepen", label: "CodePen", hosts: ["codepen.io"], placeholder: "https://codepen.io/username" },
  { id: "stackblitz", label: "StackBlitz", hosts: ["stackblitz.com"], placeholder: "https://stackblitz.com/@username" },
  { id: "figma", label: "Figma", hosts: ["figma.com"], placeholder: "https://figma.com/@username" },
  { id: "behance", label: "Behance", hosts: ["behance.net"], placeholder: "https://behance.net/username" },
  { id: "youtube", label: "YouTube", hosts: ["youtube.com", "youtu.be"], placeholder: "https://youtube.com/@channel" },
  { id: "x", label: "X (Twitter)", hosts: ["x.com", "twitter.com"], placeholder: "https://x.com/username" },
] as const;

/** Returns a clean https URL, or null if it is not a safe web link. */
export function cleanUrl(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString();
  } catch { return null; }
}

const matches = (host: string, h: string) => host === h || host.endsWith(`.${h}`);

export function detectPlatform(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const hit = PLATFORMS.find((p) => p.hosts.some((h) => matches(host, h)));
    if (hit) return hit.label;
    if (host.endsWith("vercel.app")) return "Vercel";
    if (host.endsWith("netlify.app")) return "Netlify";
    if (host.endsWith("github.io")) return "GitHub Pages";
    return host;
  } catch { return "Link"; }
}

/** True when the URL really belongs to the chosen platform (stops pasting the wrong site). */
export function urlMatchesPlatform(platformId: string, url: string): boolean {
  const p = PLATFORMS.find((x) => x.id === platformId);
  if (!p) return true;
  try { const host = new URL(url).hostname.replace(/^www\./, ""); return p.hosts.some((h) => matches(host, h)); } catch { return false; }
}
