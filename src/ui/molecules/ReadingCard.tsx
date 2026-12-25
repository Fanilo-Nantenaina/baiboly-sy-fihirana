import type { NamedReading } from "../../domain/types";
import { Button } from "../atoms/Button";
import { ContentCard } from "../atoms/ContentCard";
import { Icon } from "../atoms/Icon";

interface ReadingCardProps {
  reading: NamedReading;
  onOpen: () => void;
  /** Rang du chant touché. */
  onOpenHymn: (position: number) => void;
  onOpenRange: (first: number, last: number) => void;
  /** Chants que l’app rapproche de cette lecture. */
  proposed?: string[];
  onOpenProposed: (position: number) => void;
}

export function ReadingCard(props: ReadingCardProps) {
  const { reading, proposed = [], onOpen, onOpenHymn, onOpenRange, onOpenProposed } = props;
  const { kind, label, reference, absent, hymns, hymn_ranges: ranges = [] } = reading;
  return (
    <ContentCard label={label ?? kind}>
      {absent ? (
        <p className="reading-card__reference">
          {reference}
          <small>Tsy ao amin’ity Baiboly ity</small>
        </p>
      ) : (
        <button type="button" className="reading-card__reference" onClick={onOpen}>
          {reference}
          <Icon name="forward" />
        </button>
      )}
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
      {proposed.length > 0 && (
        <div className="proposals" role="group" aria-label="Hira mifanaraka">
          <span className="proposals__caption">Hira mifanaraka</span>
          {proposed.map((hymn, position) => (
            <Button key={hymn} variant="chip" onClick={() => onOpenProposed(position)}>
              {hymn}
            </Button>
          ))}
        </div>
      )}
    </ContentCard>
  );
}
