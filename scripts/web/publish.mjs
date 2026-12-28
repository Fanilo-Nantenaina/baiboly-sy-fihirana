/** Construit l’app web du commit déjà envoyé sur GitHub, et la met en ligne. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { VISITS } from "../../src/domain/visits.ts";
import { check } from "../checked.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const RELEASE = VISITS.tag;
const WORKFLOW = "site.yml";
const NOTES =
  "Le site de l’app web, tel que GitHub Pages le sert. L’app Android est dans la dernière version publiée.";
const WAIT_MS = 5_000;
const TRIES = 60;

const run = (command, ...args) =>
  execFileSync(command, args, { cwd: root, encoding: "utf8" }).trim();
const show = (command, ...args) =>
  execFileSync(command, args, { cwd: root, stdio: ["ignore", "inherit", "inherit"] });
const rest = () => new Promise((resolve) => setTimeout(resolve, WAIT_MS));

function hasRelease() {
  try {
    return Boolean(run("gh", "release", "view", RELEASE, "--json", "tagName"));
  } catch {
    return false;
  }
}

const assets = () =>
  run("gh", "release", "view", RELEASE, "--json", "assets", "--jq", ".assets[].name").split("\n");

/** GitHub garde l’ancienne page quelques instants. */
async function online(address, page) {
  for (let i = 0; i < TRIES; i++) {
    const response = await fetch(address, { cache: "no-store" }).catch(() => null);
    if (response?.ok && (await response.text()) === page) return true;
    await rest();
  }
  return false;
}

if (run("git", "status", "--porcelain"))
  throw new Error("Des modifications ne sont pas enregistrées dans Git.");
run("git", "fetch", "--quiet");
if (run("git", "rev-parse", "HEAD") !== run("git", "rev-parse", "@{u}"))
  throw new Error("Le commit à publier n’est pas sur GitHub.");
check();

show(process.execPath, join(root, "scripts/web/build.mjs"));
const page = readFileSync(join(root, "dist-web/index.html"), "utf8");

const outgoing = mkdtempSync(join(tmpdir(), "baiboly-site-"));
try {
  const archive = join(outgoing, "site.tar.gz");
  execFileSync("tar", ["-czf", "site.tar.gz", "-C", join(root, "dist-web"), "."], {
    cwd: outgoing,
  });
  /* Une préversion : les apps Android ne cherchent leur mise à jour que dans la dernière version. */
  if (!hasRelease())
    show(
      "gh",
      "release",
      "create",
      RELEASE,
      "--prerelease",
      "--title",
      "App web",
      "--notes",
      NOTES,
    );
  show("gh", "release", "upload", RELEASE, archive, "--clobber");
  /* Jamais remplacé : GitHub remettrait son compte à zéro. */
  if (!assets().includes(VISITS.file)) {
    const visits = join(outgoing, VISITS.file);
    writeFileSync(visits, "1");
    show("gh", "release", "upload", RELEASE, visits);
  }
} finally {
  rmSync(outgoing, { recursive: true, force: true });
}
show("gh", "workflow", "run", WORKFLOW);

const address = run("gh", "api", "repos/{owner}/{repo}/pages", "--jq", ".html_url");
if (!(await online(address, page))) throw new Error(`Pas encore en ligne : ${address}`);
console.log(`En ligne : ${address}`);
