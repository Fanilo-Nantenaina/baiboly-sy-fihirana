import { useWords } from "../../application/language/store";
import type { ReadingSettings } from "../../application/settings/model";
import type { Annotation, Verse } from "../../domain/types";
import { Icon } from "../atoms/Icon";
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
  focused?: boolean;
  onOpen: (query: string) => void;
  annotation?: Annotation;
  onToggle: () => void;
  onNote: () => void;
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
  focused = false,
  onOpen,
  annotation,
  onToggle,
  onNote,
}: VerseTextProps) {
  const { bible, marks } = useWords();
  const linksIn = (place?: number) => (verse.links ?? []).filter(({ note }) => note === place);
  const { color, note } = annotation ?? {};
  const named = color ? marks.markedVerse(verse.n, marks.colors[color]) : bible.verse(verse.n);
  return (
    <span
      className="verse"
      data-selected={selected}
      data-mark={color}
      data-focused={focused}
      onClick={onToggle}
    >
      {opens && (
        <button
          type="button"
          className={reading.verseNumbers ? "verse__number" : "visually-hidden"}
          aria-pressed={selected}
          aria-label={named}
        >
          {showChapter ? `${verse.chapter}:${verse.n}` : verse.n}
        </button>
      )}
      <span className="verse__text">
        <LinkedText text={text} start={start} links={linksIn()} onOpen={onOpen} />
      </span>
      {closes && note && (
        <button
          type="button"
          className="verse__marker"
          aria-label={marks.noteOn(verse.n)}
          onClick={(event) => {
            event.stopPropagation();
            onNote();
          }}
        >
          <Icon name="note" />
        </button>
      )}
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
