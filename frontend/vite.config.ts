import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The browser only talks to this dev server; /api and /media are forwarded to Django.
const backend = process.env.BACKEND_URL || "http://127.0.0.1:8000";

export default defineConfig({
  // Set VITE_BASE=/repo-name/ when hosting under https://user.github.io/repo-name/ (the GitHub Pages workflow does this for you).
  base: process.env.VITE_BASE || "/",
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/api": backend,
      "/media": backend,
    },
  },
});
