import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { isIn } from "../../domain/hymnEntry";
import { api } from "../../infrastructure/api";
import { useChurch } from "../church/store";
import { track } from "../loading";
import type { Collection, Entry, Shelf } from "../../domain/types";

interface ShelfStore extends Shelf {
  isFavorite: (entry: Entry) => boolean;
  toggleFavorite: (entry: Entry) => Promise<void>;
  record: (entry: Entry) => Promise<void>;
  clearHistory: () => Promise<void>;
  createCollection: (name: string, entries: Entry[]) => Promise<number>;
  saveCollection: (collection: Collection) => Promise<void>;
  deleteCollection: (id: number) => Promise<void>;
}

const EMPTY: Shelf = { favorites: [], history: [], collections: [] };

const ShelfContext = createContext<ShelfStore | null>(null);

export function ShelfProvider({ children }: { children: ReactNode }) {
  const { hymnals } = useChurch().profile;
  const [shelf, setShelf] = useState(EMPTY);
  const refresh = useCallback(() => track(api.shelf()).then(setShelf), []);

  useEffect(() => {
    refresh().catch(console.error);
  }, [refresh]);

  const store = useMemo<ShelfStore>(() => {
    const change = async <T,>(action: Promise<T>): Promise<T> => {
      const result = await action;
      await refresh();
      return result;
    };
    const isFavorite = (entry: Entry) => shelf.favorites.some((f) => f.query === entry.query);
    const known = (entry: Entry) => isIn(hymnals, entry);
    return {
      favorites: shelf.favorites.filter(known),
      history: shelf.history.filter(known),
      collections: shelf.collections.filter(
        ({ entries }) => entries.length === 0 || entries.some(known),
      ),
      isFavorite,
      toggleFavorite: (entry) => change(api.setFavorite(entry, !isFavorite(entry))),
      record: (entry) => change(api.record(entry)),
      clearHistory: () => change(api.clearHistory()),
      createCollection: (name, entries) => change(api.createCollection(name, entries)),
      saveCollection: (collection) => change(api.saveCollection(collection)),
      deleteCollection: (id) => change(api.deleteCollection(id)),
    };
  }, [shelf, refresh, hymnals]);

  return <ShelfContext.Provider value={store}>{children}</ShelfContext.Provider>;
}

export function useShelf(): ShelfStore {
  const store = useContext(ShelfContext);
  if (!store) throw new Error("ShelfProvider missing");
  return store;
}
