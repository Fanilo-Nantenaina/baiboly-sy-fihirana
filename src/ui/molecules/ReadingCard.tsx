import type { Reading } from "../../domain/types";
import { Button } from "../atoms/Button";
import { ContentCard } from "../atoms/ContentCard";
import { Icon } from "../atoms/Icon";

interface ReadingCardProps {
  kind: string;
  reading: Reading;
  onOpen: () => void;
  /** Rang du chant touché. */
  onOpenHymn: (position: number) => void;
  onOpenRange: (first: number, last: number) => void;
}

export function ReadingCard({ kind, reading, onOpen, onOpenHymn, onOpenRange }: ReadingCardProps) {
  const { label, reference, hymns, hymn_ranges: ranges = [] } = reading;
  return (
    <ContentCard label={label ?? kind}>
      <button type="button" className="reading-card__reference" onClick={onOpen}>
        {reference}
        <Icon name="forward" />
      </button>
      {hymns.length + ranges.length > 0 && (
        <div className="reading-card__hymns" role="group" aria-label="Hira">
          <Icon name="music" />
          {ranges.map(([first, last]) => (
            <Button
              key={first}
              variant="chip"
              aria-label={`Hira ${first} ka hatramin’ny ${last}`}
              onClick={() => onOpenRange(first, last)}
            >
              {first}-{last}
            </Button>
          ))}
          {hymns.map((hymn, position) => (
            <Button key={hymn} variant="chip" onClick={() => onOpenHymn(position)}>
              {hymn}
            </Button>
          ))}
        </div>
      )}
    </ContentCard>
  );
}
