import type { ReadingSettings } from "../../application/settings/model";
import type { Verse } from "../../domain/types";

interface VerseLineProps {
  verse: Verse;
  showChapter: boolean;
  reading: ReadingSettings;
  selected: boolean;
  onToggle: () => void;
}

export function VerseLine({ verse, showChapter, reading, selected, onToggle }: VerseLineProps) {
  const Tag = reading.versePerLine ? "p" : "span";
  return (
    <>
      {verse.heading && <h4 className="verse-heading">{verse.heading}</h4>}
      <Tag className="verse" data-selected={selected} onClick={onToggle}>
        <button
          type="button"
          className={reading.verseNumbers ? "verse__number" : "visually-hidden"}
          aria-pressed={selected}
          aria-label={`Andininy ${verse.n}`}
        >
          {showChapter ? `${verse.chapter}:${verse.n}` : verse.n}
        </button>
        <span className="verse__text">{verse.text}</span>
        {reading.notes &&
          verse.notes?.map((note) => (
            <span key={note} className="verse__note">
              {" "}
              [{note}]
            </span>
          ))}{" "}
      </Tag>
    </>
  );
}
