import type { HymnPlaces } from "../../application/worship/useHymnPlaces";
import type { HymnTheme, LiturgySlot } from "../../domain/types";
import { themesAt } from "../../domain/worship";
import { HymnSlot } from "./HymnSlot";

interface HymnPlaceProps {
  places: HymnPlaces;
  id: string;
  slot: LiturgySlot;
  themes: HymnTheme[];
}

/** Le chant choisi pour une place de l’office, ou de quoi le choisir. */
export function HymnPlace({ places, id, slot, themes }: HymnPlaceProps) {
  return (
    <HymnSlot
      query={places.hymns[id]}
      proposed={slot.hymns}
      themes={themesAt(slot, themes)}
      onChoose={(query) => places.put(id, [query])}
      onType={() => places.setOpen(id)}
      onClear={() => places.clear(id)}
    />
  );
}
