import { useState } from "react";
import type { VerseId } from "../../domain/types";

export interface Annotating {
  verses: VerseId[];
  open: boolean;
  annotate: (verses: VerseId[]) => void;
  close: () => void;
}

/** Garde les versets affichés pendant que la feuille se referme. */
export function useAnnotating(): Annotating {
  const [state, setState] = useState<Pick<Annotating, "verses" | "open">>({
    verses: [],
    open: false,
  });
  return {
    ...state,
    annotate: (verses: VerseId[]) => setState({ verses, open: true }),
    close: () => setState(({ verses }) => ({ verses, open: false })),
  };
}
