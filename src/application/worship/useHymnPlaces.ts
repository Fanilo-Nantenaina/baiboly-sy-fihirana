import { useState } from "react";
import { fill, type HymnChoices } from "../../domain/worship";
import { hymnsOf } from "../content/texts";

/** Chants posés aux places d’un office ; `open` est celle que le pavé va remplir. */
export function useHymnPlaces(
  slots: string[],
  hymns: HymnChoices,
  keep: (hymns: HymnChoices) => void,
) {
  const [open, setOpen] = useState<string | null>(null);
  const put = (slot: string, queries: string[]) => keep(fill(slots, hymns, slot, queries));
  return {
    hymns,
    open,
    setOpen,
    put,
    type: async (slot: string, input: string) =>
      put(
        slot,
        (await hymnsOf(input)).map(({ query }) => query),
      ),
    clear: (slot: string) => {
      const { [slot]: _, ...others } = hymns;
      keep(others);
    },
  };
}

export type HymnPlaces = ReturnType<typeof useHymnPlaces>;
