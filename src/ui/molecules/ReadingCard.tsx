import { useWords } from "../../application/language/store";
import { Fragment } from "react";
import type { NamedReading } from "../../domain/types";
import { Button } from "../atoms/Button";
import { ContentCard } from "../atoms/ContentCard";
import { Icon } from "../atoms/Icon";

interface ReadingCardProps {
  /** Le texte lu, ou ceux entre lesquels le livre laisse choisir. */
  choices: NamedReading[];
  onOpen: (choice: number) => void;
  /** Rang du chant touché, parmi ceux du texte `choice`. */
  onOpenHymn: (choice: number, position: number) => void;
  onOpenRange: (first: number, last: number) => void;
  /** Chants que l’app rapproche de cette lecture. */
  proposed?: string[];
  onOpenProposed: (position: number) => void;
}

export function ReadingCard(props: ReadingCardProps) {
  const { or, reader, hymns: words } = useWords();
  const { choices, proposed = [], onOpen, onOpenHymn, onOpenRange, onOpenProposed } = props;
  const { kind, label } = choices[0];
  const sung = choices.some(({ hymns, hymn_ranges = [] }) => hymns.length + hymn_ranges.length > 0);
  return (
    <ContentCard label={label ?? kind}>
      {choices.map(({ reference, absent }, choice) => (
        <Fragment key={reference}>
          {choice > 0 && <span className="reading-card__or">{or}</span>}
          {absent ? (
            <p className="reading-card__reference">
              {reference}
              <small>{reader.absent}</small>
            </p>
          ) : (
            <button
              type="button"
              className="reading-card__reference"
              onClick={() => onOpen(choice)}
            >
              {reference}
              <Icon name="forward" />
            </button>
          )}
        </Fragment>
      ))}
      {sung && (
        <div className="reading-card__hymns" role="group" aria-label={words.hymn}>
          <Icon name="music" />
          {choices.map(({ reference, hymns, hymn_ranges = [] }, choice) => (
            <Fragment key={reference}>
              {hymn_ranges.map(([first, last]) => (
                <Button
                  key={first}
                  variant="chip"
                  aria-label={words.range(first, last)}
                  onClick={() => onOpenRange(first, last)}
                >
                  {first}-{last}
                </Button>
              ))}
              {hymns.map((hymn, position) => (
                <Button key={hymn} variant="chip" onClick={() => onOpenHymn(choice, position)}>
                  {hymn}
                </Button>
              ))}
            </Fragment>
          ))}
        </div>
      )}
      {proposed.length > 0 && (
        <div className="proposals" role="group" aria-label={words.matching}>
          <span className="proposals__caption">{words.matching}</span>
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
