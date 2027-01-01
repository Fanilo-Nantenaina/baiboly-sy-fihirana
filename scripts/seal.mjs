/** Ferme les textes du site, que seul le moteur rouvre : le même format que `crates/fihirana-seal`. */
import { createCipheriv, createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const PRIVATE = join(root, "seal.key");
const TRIAL = join(root, "crates/fihirana-seal/trial.key");
const NONCE = 12;

const secret = readFileSync(existsSync(PRIVATE) ? PRIVATE : TRIAL);
const digest = (...parts) => {
  const hash = createHash("sha256");
  for (const part of parts) hash.update(part);
  return hash.digest();
};
const key = (purpose) => digest(secret, purpose);

/** La clé d’essai est dans Git : elle ne protège rien. */
export function checkSeal() {
  if (!existsSync(PRIVATE))
    throw new Error("« seal.key » manque : les textes seraient fermés par la clé d’essai.");
}

export function close(name, content) {
  const nonce = digest(key("nonce"), name, "\n", content).subarray(0, NONCE);
  const cipher = createCipheriv("chacha20-poly1305", key("parts"), nonce, { authTagLength: 16 });
  cipher.setAAD(Buffer.from(name), { plaintextLength: content.length });
  return Buffer.concat([nonce, cipher.update(content), cipher.final(), cipher.getAuthTag()]);
}
