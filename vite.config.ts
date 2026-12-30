/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const host = process.env.TAURI_DEV_HOST;

const platform = (name: string) =>
  fileURLToPath(new URL(`src/infrastructure/platform/${name}`, import.meta.url));

/** Preact fait ici le travail de React, pour trois fois moins d’octets à télécharger. */
const WEB = {
  "#platform": platform("web"),
  "react/jsx-runtime": "preact/jsx-runtime",
  "react-dom/client": "preact/compat/client",
  "react-dom": "preact/compat",
  react: "preact/compat",
};

/** `--mode web` construit l’interface de l’app web ; `scripts/web/build.mjs` fait le reste du site. */
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: { alias: mode === "web" ? WEB : { "#platform": platform("tauri") } },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
    watch: { ignored: ["**/src-tauri/**", "**/target/**", "**/content/**"] },
  },
  base: mode === "web" ? "./" : "/",
  /** À la première visite, le script vient d’un paquet : il n’a pas d’adresse d’où chercher ses sons. */
  experimental: {
    renderBuiltUrl: (file, { hostType }) =>
      mode === "web" && hostType === "js"
        ? { runtime: `new URL(${JSON.stringify(file)}, document.baseURI).href` }
        : undefined,
  },
  build: {
    target: mode === "web" ? "safari15" : "es2022",
    outDir: "dist",
    assetsInlineLimit: mode === "web" ? 0 : undefined,
  },
  test: { environment: "node", include: ["src/**/*.test.ts"], testTimeout: 20_000 },
}));
