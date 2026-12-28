import type { Language } from "../../domain/language";
import { en } from "./en";
import { fr } from "./fr";
import { mg } from "./mg";

/** Tout ce que dit l’interface : le malgache en donne la forme, chaque langue la remplit. */
export type Words = typeof mg;

export const CATALOGS: Record<Language, Words> = { mg, fr, en };
