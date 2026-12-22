import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";

// After the build: tell the service worker which files the app is made of, so Studify opens offline once it has been visited,
// and give every build its own cache name so old files are cleaned up automatically.
function offlineManifest(): Plugin {
  let outDir = "dist";
  return {
    name: "studify-offline-manifest",
    apply: "build",
    enforce: "post",
    configResolved(config) { outDir = resolve(config.root, config.build.outDir); },
    closeBundle() {
      const assets = readdirSync(resolve(outDir, "assets")).filter((f) => /\.(js|css)$/.test(f)).sort().map((f) => `assets/${f}`);
      const swPath = resolve(outDir, "sw.js");
      const hash = createHash("sha1").update(assets.join("|")).digest("hex").slice(0, 8);
      const sw = readFileSync(swPath, "utf8")
        .replace('const VERSION = "studify-v1";', `const VERSION = "studify-${hash}";`)
        .replace("const BUILD_ASSETS = [];", `const BUILD_ASSETS = ${JSON.stringify(assets)};`);
      writeFileSync(swPath, sw);
    },
  };
}

// The browser only talks to this dev server; /api and /media are forwarded to Django.
const backend = process.env.BACKEND_URL || "http://127.0.0.1:8000";

// A production site built with a missing or wrong API address looks fine but cannot sign in or load data.
// Stop that Vercel build instead: the previous deployment then stays live.
if (process.env.VERCEL_ENV === "production" && !/^https:\/\/.+\/api\/v1\/?$/.test(process.env.VITE_API_URL ?? "")) {
  throw new Error("Set VITE_API_URL in Vercel to https://<your-render-service>.onrender.com/api/v1 and redeploy.");
}

export default defineConfig({
  // Set VITE_BASE=/repo-name/ when hosting under https://user.github.io/repo-name/ (the GitHub Pages workflow does this for you).
  base: process.env.VITE_BASE || "/",
  plugins: [react(), tailwindcss(), offlineManifest()],
  build: {
    // Libraries go in their own files, so returning visitors keep them cached after an app update.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": backend,
      "/media": backend,
    },
  },
});
