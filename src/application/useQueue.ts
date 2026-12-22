import { useState } from "react";

export interface Queue {
  items: string[];
  add: (query: string) => void;
  remove: (position: number) => void;
  /** Tout ce qui est choisi, `last` compris, en une seule saisie ; la file se vide. */
  take: (last?: string | null) => string;
}

export function useQueue(): Queue {
  const [items, setItems] = useState<string[]>([]);
  return {
    items,
    add: (query) => setItems([...items, query]),
    remove: (position) => setItems(items.filter((_, other) => other !== position)),
    take: (last) => {
      setItems([]);
      return (last ? [...items, last] : items).join(" ; ");
    },
  };
}
