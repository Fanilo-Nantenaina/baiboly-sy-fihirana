import { useEffect, useState } from "react";
import type { VerseId } from "../domain/types";
import { useBackGuard } from "./navigation/store";

const keyOf = ({ book, chapter, n }: VerseId) => `${book}:${chapter}:${n}`;

export interface Selection {
  verses: VerseId[];
  has: (verse: VerseId) => boolean;
  toggle: (verse: VerseId) => void;
  clear: () => void;
}

export function useSelection(scope: string | undefined): Selection {
  const [selected, setSelected] = useState<Map<string, VerseId>>(new Map());
  const clear = () => setSelected(new Map());
  useEffect(clear, [scope]);
  useBackGuard(selected.size > 0, clear);
  return {
    verses: [...selected.values()],
    has: (verse) => selected.has(keyOf(verse)),
    toggle: (verse) =>
      setSelected((current) => {
        const next = new Map(current);
        if (!next.delete(keyOf(verse))) next.set(keyOf(verse), verse);
        return next;
      }),
    clear,
  };
}
