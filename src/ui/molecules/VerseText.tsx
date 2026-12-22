import type { ReadingSettings } from "../../application/settings/model";
import type { Verse } from "../../domain/types";

interface VerseTextProps {
  verse: Verse;
  text?: string;
  opens?: boolean;
  closes?: boolean;
  showChapter: boolean;
  reading: ReadingSettings;
  selected: boolean;
  onToggle: () => void;
}

export function VerseText({
  verse,
  text = verse.text,
  opens = true,
  closes = true,
  showChapter,
  reading,
  selected,
  onToggle,
}: VerseTextProps) {
  return (
    <span className="verse" data-selected={selected} onClick={onToggle}>
      {opens && (
        <button
          type="button"
          className={reading.verseNumbers ? "verse__number" : "visually-hidden"}
          aria-pressed={selected}
          aria-label={`Andininy ${verse.n}`}
        >
          {showChapter ? `${verse.chapter}:${verse.n}` : verse.n}
        </button>
      )}
      <span className="verse__text">{text}</span>
      {closes &&
        reading.notes &&
        verse.notes?.map((note) => (
          <span key={note} className="verse__note">
            {" "}
            [{note}]
          </span>
        ))}{" "}
    </span>
  );
}
