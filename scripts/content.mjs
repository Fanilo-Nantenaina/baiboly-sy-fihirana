/** Importe les textes, et note de quel code ils viennent : `checked.mjs` ne laisse publier que ceux-là. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const ORIGIN = join(root, "content/origine.json");
const CODE = ["core", "import", "parts", "sources", "store"].map(
  (name) => `crates/fihirana-${name}`,
);
const TEXTS = ["content/fihirana.sqlite", "content/web/parts.json"];
/** Un import se lance bien plus souvent qu’il ne se publie : il se compile vite, à côté du reste. */
const QUICK = [
  ...["--release", "--locked", "--target-dir", "target/import"],
  ...["--config", "profile.release.lto=false", "--config", "profile.release.codegen-units=16"],
];

const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const show = (command, ...args) => execFileSync(command, args, { cwd: root, stdio: "inherit" });

const codeNow = () => git("rev-parse", ...CODE.map((folder) => `HEAD:${folder}`)).split("\n");

function textsNow() {
  const hash = createHash("sha256");
  for (const file of TEXTS) hash.update(readFileSync(join(root, file)));
  return hash.digest("hex");
}

/** Les textes en place sortent du code de ce commit, sans faute, et leurs changements ont été relus. */
export function checkContent() {
  let origin;
  try {
    origin = JSON.parse(readFileSync(ORIGIN, "utf8"));
  } catch {
    throw new Error("Textes d’origine inconnue : les importer par « pnpm content ».");
  }
  if (origin.code.join() !== codeNow().join())
    throw new Error("Le code d’import a changé depuis ces textes : relancer « pnpm content ».");
  if (origin.texts !== textsNow())
    throw new Error("Ces textes ne sont pas ceux de l’import : relancer « pnpm content ».");
  if (git("-C", "content", "status", "--porcelain"))
    throw new Error("Des textes importés n’ont pas été relus et enregistrés dans leur dépôt.");
}

function importTexts(sources) {
  rmSync(ORIGIN, { force: true });
  show("cargo", "run", ...QUICK, "--package", "fihirana-import", "--", sources, "content");
  show("git", "-C", "content", "diff", "--stat");
  if (git("status", "--porcelain", "--", ...CODE, "Cargo.lock"))
    return console.log("Import d’essai : son code n’est pas enregistré dans Git.");
  writeFileSync(ORIGIN, JSON.stringify({ code: codeNow(), texts: textsNow() }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sources = process.argv[2] ?? process.env.BAIBOLY_SOURCES;
  if (!sources) throw new Error("Dossier des sources : en argument, ou dans BAIBOLY_SOURCES.");
  importTexts(sources);
}
