/**
 * Rien ne se publie sans preuve : contrôle réussi sur GitHub pour ce commit, avec les mêmes outils,
 * puis les textes réels vérifiés ici.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkContent } from "./content.mjs";
import { checkSeal } from "./seal.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const WORKFLOW = "check.yml";
/** Les paquets dont les tests lisent les textes importés, absents de Git. */
const READS_THE_TEXTS = ["fihirana-import", "fihirana-web"];

const run = (command, ...args) =>
  execFileSync(command, args, { cwd: root, encoding: "utf8" }).trim();

function provenOnGitHub(commit) {
  const query = ["--workflow", WORKFLOW, "--commit", commit, "--json", "status,conclusion,url"];
  const runs = JSON.parse(run("gh", "run", "list", ...query));
  if (runs.some(({ conclusion }) => conclusion === "success")) return;
  const last = runs[0];
  throw new Error(
    last
      ? `Le contrôle de ce commit n’est pas passé (${last.conclusion || last.status}) : ${last.url}`
      : "Aucun contrôle n’a tourné sur ce commit.",
  );
}

/** L’enveloppe Android n’est contrôlée que lorsqu’elle change : c’est son dernier contrôle qui compte. */
function provenOnAndroid() {
  const query = ["--workflow", "android.yml", "--status", "completed", "--limit", "1"];
  const [last] = JSON.parse(run("gh", "run", "list", ...query, "--json", "conclusion,url"));
  if (last?.conclusion !== "success")
    throw new Error(`L’enveloppe Android n’est pas contrôlée : ${last?.url ?? "aucun essai"}`);
}

function sameTools() {
  const [, wanted] = /^rust-version = "(.+)"/m.exec(readFileSync(join(root, "Cargo.toml"), "utf8"));
  const [, used] = run("rustc", "--version").split(" ");
  if (used !== wanted)
    throw new Error(`Rust ${used} ici, ${wanted} au contrôle : les accorder dans Cargo.toml.`);
  execFileSync("pnpm", ["install", "--frozen-lockfile"], {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
}

/** Les partitions que leurs auteurs n’ont pas permis de publier ne sortent pas de ce poste. */
function nothingPrivate() {
  if (existsSync(join(root, "content/solfa")))
    throw new Error("Des partitions privées sont dans « content/solfa ».");
}

export function check({ android = false } = {}) {
  nothingPrivate();
  provenOnGitHub(run("git", "rev-parse", "HEAD"));
  if (android) provenOnAndroid();
  sameTools();
  checkSeal();
  checkContent();
  const packages = READS_THE_TEXTS.flatMap((name) => ["--package", name]);
  execFileSync("cargo", ["test", "--release", "--locked", ...packages, "--", "--ignored"], {
    cwd: root,
    stdio: "inherit",
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    check({ android: process.argv.includes("--android") });
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
