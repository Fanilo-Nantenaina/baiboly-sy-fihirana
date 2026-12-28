import { useWords } from "../../application/language/store";
import { useState } from "react";
import { hymnsOf, useHymnals } from "../../application/content/texts";
import type { Entry } from "../../domain/types";
import { HymnalPicker } from "../molecules/HymnalPicker";
import { Sheet } from "../molecules/Sheet";
import { HymnPad } from "./HymnPad";

interface HymnSheetProps {
  open: boolean;
  /** Un chant, ou tous ceux du tableau dans l’ordre. */
  onChoose: (hymns: Entry[]) => void;
  onClose: () => void;
}

/** Pavé numérique posé sur la page du culte. */
export function HymnSheet({ open, onChoose, onClose }: HymnSheetProps) {
  const { hymns } = useWords();
  const hymnals = useHymnals().data ?? [];
  const [chosen, setChosen] = useState<string>();
  const hymnal = hymnals.find(({ id }) => id === chosen) ?? hymnals[0];
  const choose = async (input: string) => {
    onClose();
    onChoose(await hymnsOf(input));
  };
  return (
    <Sheet title={hymns.byNumber} open={open} onClose={onClose}>
      {hymnal && open && (
        <>
          <HymnalPicker hymnals={hymnals} value={hymnal.id} onChange={setChosen} />
          <HymnPad hymnal={hymnal} action={hymns.place} onOpen={(input) => void choose(input)} />
        </>
      )}
    </Sheet>
  );
}
