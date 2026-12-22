import { useEffect, useState } from "react";
import { verseKey } from "../domain/annotations";
import type { VerseId } from "../domain/types";
import { useAnnotating, type Annotating } from "./annotations/useAnnotating";
import { useBackGuard } from "./navigation/store";

export interface Selection {
  verses: VerseId[];
  has: (verse: VerseId) => boolean;
  toggle: (verse: VerseId) => void;
  clear: () => void;
  annotating: Annotating;
}

export function useSelection(scope: string | undefined): Selection {
  const [selected, setSelected] = useState<Map<string, VerseId>>(new Map());
  const annotating = useAnnotating();
  const clear = () => setSelected(new Map());
  useEffect(clear, [scope]);
  useBackGuard(selected.size > 0, clear);
  return {
    verses: [...selected.values()],
    has: (verse) => selected.has(verseKey(verse)),
    toggle: (verse) =>
      setSelected((current) => {
        const next = new Map(current);
        if (!next.delete(verseKey(verse))) next.set(verseKey(verse), verse);
        return next;
      }),
    clear,
    annotating,
  };
}
