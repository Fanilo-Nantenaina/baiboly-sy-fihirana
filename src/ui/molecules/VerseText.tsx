import type { ReadingSettings } from "../../application/settings/model";
import type { Verse } from "../../domain/types";
import { LinkedText } from "./LinkedText";

interface VerseTextProps {
  verse: Verse;
  text?: string;
  start?: number;
  opens?: boolean;
  closes?: boolean;
  showChapter: boolean;
  reading: ReadingSettings;
  selected: boolean;
  onOpen: (query: string) => void;
  onToggle: () => void;
}

export function VerseText({
  verse,
  text = verse.text,
  start = 0,
  opens = true,
  closes = true,
  showChapter,
  reading,
  selected,
  onOpen,
  onToggle,
}: VerseTextProps) {
  const linksIn = (place?: number) => (verse.links ?? []).filter(({ note }) => note === place);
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
      <span className="verse__text">
        <LinkedText text={text} start={start} links={linksIn()} onOpen={onOpen} />
      </span>
      {closes &&
        reading.notes &&
        verse.notes?.map((note, index) => (
          <span key={note} className="verse__note">
            {" "}
            [<LinkedText text={note} links={linksIn(index)} onOpen={onOpen} />]
          </span>
        ))}{" "}
    </span>
  );
}
