import type { Language } from "../../../domain/language";
import { en } from "./en";
import { fr } from "./fr";
import { mg } from "./mg";
import type { Words } from "./model";

export const WORDS: Record<Language, Words> = { mg, fr, en };
