export interface Conjunctions {
  /** Entre deux noms. */
  two: string;
  /** Avant le dernier de plusieurs. */
  last: string;
}

/** « I », « I sy II », « I, II ary III ». */
export function enumerated(names: string[], { two, last }: Conjunctions): string {
  if (names.length < 3) return names.join(two);
  return names.slice(0, -1).join(", ") + last + names.at(-1);
}
