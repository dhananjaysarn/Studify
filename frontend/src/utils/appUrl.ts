/** Absolute URL of a page in this app, including the GitHub Pages sub-path (e.g. https://user.github.io/studify/auth/callback). */
export function appUrl(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return `${window.location.origin}${base}${path.startsWith("/") ? path : `/${path}`}`;
}
