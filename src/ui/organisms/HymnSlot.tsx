import { useWords } from "../../application/language/store";
import { useState } from "react";
import { useHymn } from "../../application/content/texts";
import { stanzasOf } from "../../domain/proposedHymn";
import type { HymnTheme, ProposedHymn } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { HymnChoice } from "./HymnChoice";
import { HymnView } from "./HymnView";

interface HymnSlotProps {
  /** Chant posé à cette place. */
  query?: string;
  /** Ce que le livre propose à cette place. */
  proposed?: ProposedHymn[];
  /** Où choisir un autre chant. */
  themes: HymnTheme[];
  onChoose: (query: string) => void;
  /** Ouvre le pavé pour un autre numéro. */
  onType: () => void;
  onClear: () => void;
}

/** Place d’un chant dans le culte : à choisir, puis chanté en entier. */
export function HymnSlot(props: HymnSlotProps) {
  const { hymns } = useWords();
  const { query, proposed = [], themes, onChoose, onType, onClear } = props;
  const [whole, setWhole] = useState(false);
  const hymn = useHymn(query);
  if (query) {
    if (!hymn) return null;
    const stanzas = stanzasOf(proposed, query);
    return (
      <div className="hymn-slot">
        <HymnView hymn={hymn} only={whole ? undefined : stanzas} />
        <div className="hymn-slot__actions">
          <Button variant="chip" onClick={onType}>
            {hymns.change}
          </Button>
          {stanzas && (
            <Button variant="chip" aria-pressed={whole} onClick={() => setWhole(!whole)}>
              {hymns.whole}
            </Button>
          )}
          <Button variant="ghost" aria-label={hymns.remove} onClick={onClear}>
            <Icon name="trash" />
          </Button>
        </div>
      </div>
    );
  }
  return (
    <HymnChoice
      proposed={proposed}
      themes={themes}
      onPropose={({ number }) => onChoose(String(number))}
      onChoose={({ query }) => onChoose(query)}
      onType={onType}
    />
  );
}
