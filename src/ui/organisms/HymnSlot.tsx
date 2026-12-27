import { useState } from "react";
import { useAsync } from "../../application/useAsync";
import { stanzasOf } from "../../domain/proposedHymn";
import type { HymnTheme, ProposedHymn } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { ContentCard } from "../atoms/ContentCard";
import { Icon } from "../atoms/Icon";
import { ProposedHymns } from "../molecules/ProposedHymns";
import { HymnOffer } from "./HymnOffer";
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
  const { query, proposed = [], themes, onChoose, onType, onClear } = props;
  const [whole, setWhole] = useState(false);
  const reply = useAsync(
    () => (query ? api.ask(query, "hymns") : Promise.resolve(null)),
    [query],
  ).data;
  if (query) {
    const answer = reply?.answer;
    if (answer?.type !== "hymn") return null;
    const stanzas = stanzasOf(proposed, query);
    return (
      <div className="hymn-slot">
        <HymnView hymn={answer.value} only={whole ? undefined : stanzas} />
        <div className="hymn-slot__actions">
          <Button variant="chip" onClick={onType}>
            Ovana ny hira
          </Button>
          {stanzas && (
            <Button variant="chip" aria-pressed={whole} onClick={() => setWhole(!whole)}>
              Hira manontolo
            </Button>
          )}
          <Button variant="ghost" aria-label="Esorina ny hira" onClick={onClear}>
            <Icon name="trash" />
          </Button>
        </div>
      </div>
    );
  }
  return (
    <ContentCard label="Hira">
      <div className="option-row">
        <Button onClick={onType}>
          <Icon name="add" /> Laharana
        </Button>
        <ProposedHymns hymns={proposed} onSelect={({ number }) => onChoose(String(number))} />
      </div>
      <HymnOffer themes={themes} onChoose={({ query }) => onChoose(query)} />
    </ContentCard>
  );
}
