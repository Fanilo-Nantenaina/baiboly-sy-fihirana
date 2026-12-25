import { useAsync } from "../../application/useAsync";
import { useChurch } from "../../application/church/store";
import { hymnChip } from "../../domain/hymnEntry";
import type { Entry } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { ContentCard } from "../atoms/ContentCard";
import { Icon } from "../atoms/Icon";
import { HymnView } from "./HymnView";

interface HymnSlotProps {
  /** Chant posé à cette place. */
  query?: string;
  suggestions: Entry[];
  onChoose: (query: string) => void;
  /** Ouvre le pavé pour un autre numéro. */
  onType: () => void;
  onClear: () => void;
}

/** Place d’un chant dans le culte : à choisir, puis chanté en entier. */
export function HymnSlot({ query, suggestions, onChoose, onType, onClear }: HymnSlotProps) {
  const [mainHymnal] = useChurch().profile.hymnals;
  const reply = useAsync(
    () => (query ? api.ask(query, "hymns") : Promise.resolve(null)),
    [query],
  ).data;
  if (query) {
    const answer = reply?.answer;
    if (answer?.type !== "hymn") return null;
    return (
      <div className="hymn-slot">
        <HymnView hymn={answer.value} />
        <div className="hymn-slot__actions">
          <Button variant="chip" onClick={onType}>
            Ovay ny hira
          </Button>
          <Button variant="ghost" aria-label="Esory ny hira" onClick={onClear}>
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
        {suggestions.map((entry) => (
          <Button
            key={entry.query}
            variant="chip"
            aria-label={`Hira ${hymnChip(entry, mainHymnal)}`}
            onClick={() => onChoose(entry.query)}
          >
            {hymnChip(entry, mainHymnal)}
          </Button>
        ))}
      </div>
    </ContentCard>
  );
}
