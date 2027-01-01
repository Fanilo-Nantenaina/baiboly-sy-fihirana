/** Construit le site de l’app web dans `dist-web`. Les textes doivent déjà être importés dans `content/web`. */
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { close } from "../seal.mjs";
import { bundleInterface, bundlePresentation, bundleScript } from "./bundle.mjs";
import { buildEngine } from "./engine.mjs";
import { manifest, pageOf, presentationOf } from "./page.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const out = join(root, "dist-web");
const lzma = createRequire(import.meta.url)("lzma");

const TYPES = {
  ".bin": "application/octet-stream",
  ".css": "text/css",
  ".js": "text/javascript",
  ".wasm": "application/wasm",
};
const COMPRESSED_BY_THE_HOST = new Set([".css", ".js", ".html", ".wasm", ".json", ".webmanifest"]);
const COMPRESSION_LEVEL = 9;

const markOf = (content) => createHash("sha256").update(content).digest("hex").slice(0, 10);

/** Ce que le fichier pèse sur le réseau. */
const weightOf = (path, content) =>
  COMPRESSED_BY_THE_HOST.has(extname(path)) ? gzipSync(content).length : content.length;

/** L’adresse que l’on envoie à qui ne connaît pas encore l’app. */
const PRESENTATION = "fampidinana/";

const site = new Map();

function add(path, content) {
  site.set(path, Buffer.from(content));
  return path;
}

/** Nommé d’après son contenu : une version suivante ne retélécharge que ce qui change. */
const addMarked = (folder, name, extension, content) =>
  add(`${folder}/${name}.${markOf(content)}${extension}`, content);

/** Voir `src/web/shared/pack.ts`. */
function packed(paths) {
  const files = paths.map((path) => ({ path, content: site.get(path) }));
  const list = files.map(({ path, content }) => {
    return { path, type: TYPES[extname(path)], size: content.length };
  });
  const whole = Buffer.concat([
    Buffer.from(`${JSON.stringify(list)}\n`),
    ...files.map(({ content }) => content),
  ]);
  return Uint8Array.from(lzma.compress(whole, COMPRESSION_LEVEL), (byte) => byte & 0xff);
}

/** Fermés ici, rouverts par le moteur : voir `crates/fihirana-seal`. */
const plain = JSON.parse(readFileSync(join(root, "content/web/parts.json"), "utf8"));
const texts = Object.fromEntries(
  Object.entries(plain).map(([name, { file }]) => {
    const closed = close(name, readFileSync(join(root, "content/web", file)));
    const path = addMarked("soratra", name, ".bin", closed);
    return [name, { file: basename(path), size: closed.length }];
  }),
);

const engine = addMarked("assets", "moteur", ".wasm", buildEngine(root));
const { page, files } = await bundleInterface(root);
for (const [name, content] of files) add(`assets/${name}`, content);
const find = (extension) => [...files.keys()].find((name) => name.endsWith(extension));

const script = `assets/${find(".js")}`;
const style = `assets/${find(".css")}`;
const base = `soratra/${texts.base.file}`;
const workerCode = await bundleScript(root, "src/web/worker/main.ts", {
  TEXTS: texts,
  ENGINE: engine,
});
const worker = addMarked("assets", "mpiasa", ".js", workerCode);

const opening = [script, style, worker, engine, base];
const packPath = addMarked("assets", "app", ".bin", packed(opening));
const pack = { url: packPath, size: site.get(packPath).length };
const boot = await bundleScript(root, "src/web/boot/main.ts", {
  SITE: { pack, style, script, worker, engine, base },
});

for (const size of [180, 192, 512])
  add(`${size}.png`, readFileSync(join(root, `scripts/web/icons/${size}.png`)));
add("manifest.webmanifest", JSON.stringify(manifest));
const html = pageOf(page, boot);
add("index.html", html);
const keptPage = addMarked("assets", "pejy", ".html", html);

/** Une police que l’on ne choisit que dans les réglages. */
const OPTIONAL_FONT = "atkinson";
const fonts = [...files.keys()].filter((name) => name.endsWith(".woff2"));
const sounds = [...files.keys()].filter((name) => name.endsWith(".mp3"));
const [optional, usual] = [true, false].map((wanted) =>
  fonts.filter((name) => name.startsWith(OPTIONAL_FONT) === wanted).map((name) => `assets/${name}`),
);
const shell = [keptPage, ...opening, ...usual, ...sounds.map((name) => `assets/${name}`)];
const weights = Object.fromEntries(shell.map((path) => [path, weightOf(path, site.get(path))]));
const service = await bundleScript(root, "src/web/worker/service.ts", {
  PAGE: keptPage,
  PRESENTATION,
  SHELL: weights,
  PACK: { ...pack, paths: opening },
  TEXTS: texts,
  OPTIONAL: optional,
});
add("sw.js", service);

const presentation = await bundlePresentation(root);
for (const [name, content] of presentation.files) add(`assets/${name}`, content);
const look = `assets/${[...presentation.files.keys()].find((name) => name.endsWith(".css"))}`;
for (const shown of presentation.pages)
  add(`${PRESENTATION}${shown.folder}index.html`, presentationOf(shown, presentation.script, look));

/** GitHub Pages sert les fichiers tels quels. */
add(".nojekyll", "");

rmSync(out, { recursive: true, force: true });
for (const [path, content] of site) {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), content);
}
if (process.argv[2]) cpSync(out, process.argv[2], { recursive: true });

const kilobytes = (paths) => {
  const total = paths.reduce((sum, path) => sum + weightOf(path, site.get(path)), 0);
  return `${(total / 1024).toFixed(0)} Ko`;
};
console.log(`page : ${kilobytes(["index.html"])}, app : ${kilobytes([packPath])}`);
console.log(
  `polices : ${kilobytes(usual)}, sons : ${kilobytes(sounds.map((name) => `assets/${name}`))}, service : ${kilobytes(["sw.js"])}`,
);
console.log(
  `textes : ${kilobytes([...site.keys()].filter((path) => path.startsWith("soratra/")))}`,
);
