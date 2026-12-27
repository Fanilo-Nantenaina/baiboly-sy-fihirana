/** Rien ne se publie sans preuve : contrôle réussi sur GitHub pour ce commit, puis les textes réels vérifiés ici. */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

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

export function check() {
  provenOnGitHub(run("git", "rev-parse", "HEAD"));
  const packages = READS_THE_TEXTS.flatMap((name) => ["--package", name]);
  execFileSync("cargo", ["test", "--release", "--locked", ...packages, "--", "--ignored"], {
    cwd: root,
    stdio: "inherit",
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    check();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
