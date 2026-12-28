/**
 * Écrit les nouveautés d’une version pour sa page GitHub : `node scripts/notes.mjs 0.8.0 nouveautes.txt`.
 * Le malgache d’abord, puis chaque langue sous son nom : l’app y retrouve la sienne.
 */
import { writeFileSync } from "node:fs";
import { news as en } from "../src/application/language/en/news.ts";
import { news as fr } from "../src/application/language/fr/news.ts";
import { news as mg } from "../src/application/language/mg/news.ts";
import { LANGUAGES } from "../src/domain/language.ts";

const [version, file] = process.argv.slice(2);
const news = { mg, fr, en };
const sections = LANGUAGES.flatMap(({ id, name }, rank) => {
  const notes = news[id].find((it) => it.version === version)?.notes ?? [];
  if (notes.length === 0) return [];
  const lines = notes.map((note) => `- ${note}\n`).join("");
  return [rank === 0 ? lines : `${name}\n\n${lines}`];
});
if (sections.length === 0) console.log(`La version ${version} n’annonce aucune nouveauté.`);
writeFileSync(file, sections.join("\n"));
