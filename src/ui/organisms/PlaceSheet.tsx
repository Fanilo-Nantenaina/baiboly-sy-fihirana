import { useWords } from "../../application/language/store";
import type { HymnPlaces } from "../../application/worship/useHymnPlaces";
import { HymnSheet } from "./HymnSheet";

/** Pavé qui pose un chant, ou tous ceux du tableau, à partir de la place ouverte. */
export function PlaceSheet({ places }: { places: HymnPlaces }) {
  const { hymns } = useWords();
  const { open, setOpen, type } = places;
  return (
    <HymnSheet
      open={open !== null}
      action={hymns.place}
      onChoose={(input) => open && void type(open, input)}
      onClose={() => setOpen(null)}
    />
  );
}
