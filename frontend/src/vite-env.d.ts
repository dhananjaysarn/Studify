declare module "*.css";

interface ImportMetaEnv {
  readonly PROD: boolean; // true in the built site, false in `npm run dev`
  readonly BASE_URL: string; // "/" or "/repo-name/" (set with VITE_BASE when building for GitHub Pages)
  readonly VITE_API_URL?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_AUTH_PROVIDERS?: string; // comma list, default "google,github"
  readonly VITE_SUPABASE_ANON_KEY?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv; }
