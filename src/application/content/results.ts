import { useEffect, useState } from "react";
import type { Hit, HitGroup, SearchResults } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { report } from "../journal";
import { track } from "../loading";
import { useKept } from "../useKept";

export type Kind = keyof SearchResults;

/** Où l’on en est dans les derniers résultats ouverts. */
const START = { page: "", filter: "all", reached: 0 };

/** La liste choisie et la longueur déjà déroulée, retrouvées en revenant d’un résultat. */
export function useResultsPlace(page: string) {
  const [kept, keep] = useKept("results", START);
  const { filter, reached } = kept.page === page ? kept : START;
  return {
    filter,
    reached,
    choose: (next: string) => keep({ page, filter: next, reached: 0 }),
    reach: (count: number) => keep({ page, filter, reached: count }),
  };
}

/** Les résultats d’une liste, page après page, jusqu’à la longueur voulue. */
export function useHits(query: string, kind: Kind, first: HitGroup, wanted: number): Hit[] {
  const [more, setMore] = useState<{ after: HitGroup; hits: Hit[] }>({ after: first, hits: [] });
  const next = more.after === first ? more.hits : [];
  const hits = [...first.hits, ...next];
  const missing = hits.length < Math.min(wanted, first.total);
  useEffect(() => {
    if (!missing) return;
    let active = true;
    track(api.moreHits(query, kind, hits.length, wanted)).then((page) => {
      // Des textes arrivés entre-temps décalent la liste : elle est redemandée en entier.
      if (active && page.total === first.total)
        setMore({ after: first, hits: [...next, ...page.hits] });
    }, report);
    return () => {
      active = false;
    };
  }, [query, kind, first, hits.length, missing]);
  return hits;
}
