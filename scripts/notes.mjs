/** Écrit les nouveautés d’une version pour sa page GitHub : `node scripts/notes.mjs 0.8.0 nouveautes.txt`. */
import { writeFileSync } from "node:fs";
import { VERSIONS } from "../src/application/updates/notes.ts";

const [version, file] = process.argv.slice(2);
const notes = VERSIONS.find((it) => it.version === version)?.notes ?? [];
if (notes.length === 0) console.log(`La version ${version} n’annonce aucune nouveauté.`);
writeFileSync(file, notes.map((note) => `- ${note}\n`).join(""));
