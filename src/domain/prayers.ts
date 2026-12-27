import type { Prayer } from "./types";

export const prayerQuery = (church: string, { id }: Prayer) => `${church} ${id}`;

/** Paroles sans les indications, telles qu’on les dit. */
export const spoken = ({ steps }: Prayer) => steps.filter(({ voice }) => voice !== "rubric");

export const firstWords = (prayer: Prayer): string | undefined => spoken(prayer)[0]?.lines[0];
