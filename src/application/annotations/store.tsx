import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { verseKey } from "../../domain/annotations";
import type { AnnotatedVerse, MarkColor, VerseId } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { track } from "../loading";

interface AnnotationsStore {
  verses: AnnotatedVerse[];
  on: (verse: VerseId) => AnnotatedVerse | undefined;
  setColor: (verses: VerseId[], color: MarkColor | null) => Promise<void>;
  setNote: (verse: VerseId, note: string) => Promise<void>;
}

const AnnotationsContext = createContext<AnnotationsStore | null>(null);

export function AnnotationsProvider({ children }: { children: ReactNode }) {
  const [verses, setVerses] = useState<AnnotatedVerse[]>([]);
  const refresh = useCallback(() => track(api.annotations()).then(setVerses), []);

  useEffect(() => {
    refresh().catch(console.error);
  }, [refresh]);

  const store = useMemo<AnnotationsStore>(() => {
    const index = new Map(verses.map((verse) => [verseKey(verse), verse]));
    return {
      verses,
      on: (verse) => index.get(verseKey(verse)),
      setColor: (selection, color) => api.setColor(selection, color).then(refresh),
      setNote: (verse, note) => api.setNote(verse, note).then(refresh),
    };
  }, [verses, refresh]);

  return <AnnotationsContext.Provider value={store}>{children}</AnnotationsContext.Provider>;
}

export function useAnnotations(): AnnotationsStore {
  const store = useContext(AnnotationsContext);
  if (!store) throw new Error("AnnotationsProvider missing");
  return store;
}
