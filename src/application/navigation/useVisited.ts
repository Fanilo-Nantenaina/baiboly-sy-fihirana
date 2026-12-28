import { useState } from "react";
import { choosesChurch, type Location, type Tab } from "./model";

/** Un onglet ouvert, et l’Église dont il montre les textes. */
interface Visit {
  tab: Tab;
  church: string;
}

/** Les onglets déjà ouverts restent prêts ; ceux d’une autre Église repartent de zéro. */
export function useVisited(location: Location, church: string): Visit[] {
  const { tab } = location;
  const [visits, setVisits] = useState<Visit[]>([]);
  const kept = visits.filter(
    (visit) => visit.church === church || (visit.tab === tab && choosesChurch(location)),
  );
  const isOpen = kept.some((visit) => visit.tab === tab);
  const next = isOpen ? kept : [...kept, { tab, church }];
  if (next.length !== visits.length || !isOpen) setVisits(next);
  return next;
}
