/** Interface et scripts du navigateur, réduits et compilés pour Safari 15. */
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { slimFont } from "./fonts.mjs";

const TARGET = "safari15";

/** Fichiers de l’interface : chemin dans `assets/`, contenu. */
export async function bundleInterface(root) {
  const outDir = mkdtempSync(join(tmpdir(), "baiboly-web-"));
  try {
    await build({ root, mode: "web", logLevel: "warn", build: { outDir, emptyOutDir: true } });
    const names = readdirSync(join(outDir, "assets"));
    const files = new Map(names.map((name) => [name, readFileSync(join(outDir, "assets", name))]));
    const page = readFileSync(join(outDir, "index.html"), "utf8");
    return { page, files: await withSlimFonts(files) };
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}

/** Le WOFF 1 ne sert à aucun navigateur capable d’ouvrir l’app. */
async function withSlimFonts(files) {
  const slim = new Map();
  for (const [name, content] of files) {
    if (name.endsWith(".woff")) continue;
    slim.set(name, name.endsWith(".woff2") ? await slimFont(content) : content);
  }
  for (const [name, content] of slim) {
    if (!name.endsWith(".css")) continue;
    const css = content
      .toString("utf8")
      .replace(/,\s*url\([^)]*\.woff\)\s*format\([^)]*\)/g, "")
      .replaceAll("woff2-variations", "woff2");
    slim.set(name, Buffer.from(css));
  }
  return slim;
}

/** Un script autonome ; `constants` y sont écrites en clair. */
export async function bundleScript(root, entry, constants) {
  const define = Object.entries(constants).map(([name, value]) => [name, JSON.stringify(value)]);
  const { output } = await build({
    root,
    configFile: false,
    logLevel: "warn",
    define: Object.fromEntries(define),
    build: {
      write: false,
      target: TARGET,
      modulePreload: false,
      rolldownOptions: { input: join(root, entry), output: { format: "iife" } },
    },
  });
  return output[0].code.trim();
}
