import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Writes dist/sw.js with the exact files of this build, so every deploy
    // replaces the previous one as a whole.
    VitePWA({
      registerType: "autoUpdate",
      manifest: false, // index.html links public/manifest.json
      workbox: {
        globPatterns: [
          "**/*.{js,css,html,svg,png,json}",
          "**/archivo-latin-standard-normal-*.woff2",
        ],
        globIgnores: ["sw-legacy-cleanup.js"],
        importScripts: ["sw-legacy-cleanup.js"],
      },
    }),
  ],
  build: {
    outDir: "dist",
    assetsDir: "assets",
  },
  base: mode === "development" ? "/" : "/plants-app/",
}));
