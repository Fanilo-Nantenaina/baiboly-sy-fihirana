import type { Hymn, Stanza } from "./types";

const STAR = "*";

/** Une note étoilée explique un vers ; toute autre parle du chant entier. */
const isStarred = (note: string | null) => note?.startsWith(STAR) ?? false;

export const hymnNote = ({ note }: Pick<Hymn, "note">) => (isStarred(note) ? null : note);

export const stanzaNote = ({ note }: Pick<Hymn, "note">, { lines }: Pick<Stanza, "lines">) =>
  isStarred(note) && lines.some((line) => line.includes(STAR)) ? note : null;
