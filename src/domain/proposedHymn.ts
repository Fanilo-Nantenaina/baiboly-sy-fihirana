import type { ProposedHymn } from "./types";

/** « 242:4 » : la strophe 4 du chant 242. */
export const proposalMark = ({ number, stanzas }: ProposedHymn) =>
  stanzas ? `${number}:${stanzas.join(", ")}` : String(number);

export const proposalName = ({ number, stanzas }: ProposedHymn) =>
  stanzas ? `Hira ${number}, andininy ${stanzas.join(", ")}` : `Hira ${number}`;

/** Strophes à chanter quand le chant posé est l’un de ceux du livre. */
export const stanzasOf = (proposed: ProposedHymn[], query: string) =>
  proposed.find(({ number }) => String(number) === query)?.stanzas;
