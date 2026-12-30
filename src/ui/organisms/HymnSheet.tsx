import { useWords } from "../../application/language/store";
import { useState } from "react";
import { useHymnals } from "../../application/content/texts";
import { HymnalPicker } from "../molecules/HymnalPicker";
import { Sheet } from "../molecules/Sheet";
import { HymnPad } from "./HymnPad";

interface HymnSheetProps {
  open: boolean;
  /** Ce que fait l’appui sur le numéro écrit. */
  action?: string;
  /** Un chant, ou tous ceux du tableau dans l’ordre, en une seule saisie. */
  onChoose: (input: string) => void;
  onClose: () => void;
}

/** Pavé numérique posé sur la page du culte. */
export function HymnSheet({ open, action, onChoose, onClose }: HymnSheetProps) {
  const { hymns } = useWords();
  const hymnals = useHymnals().data ?? [];
  const [chosen, setChosen] = useState<string>();
  const hymnal = hymnals.find(({ id }) => id === chosen) ?? hymnals[0];
  const choose = (input: string) => {
    onClose();
    onChoose(input);
  };
  return (
    <Sheet title={hymns.byNumber} open={open} onClose={onClose}>
      {hymnal && open && (
        <>
          <HymnalPicker hymnals={hymnals} value={hymnal.id} onChange={setChosen} />
          <HymnPad hymnal={hymnal} action={action} onOpen={choose} />
        </>
      )}
    </Sheet>
  );
}
