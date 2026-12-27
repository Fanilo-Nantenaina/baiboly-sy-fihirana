/** Écrit les nouveautés d’une version pour sa page GitHub : `node scripts/notes.mjs 0.8.0 nouveautes.txt`. */
import { writeFileSync } from "node:fs";
import { VERSIONS } from "../src/application/updates/notes.ts";

const [version, file] = process.argv.slice(2);
const found = VERSIONS.find((it) => it.version === version);
if (!found) {
  console.error(`Aucune nouveauté écrite pour la version ${version}.`);
  process.exit(1);
}
writeFileSync(file, found.notes.map((note) => `- ${note}\n`).join(""));
