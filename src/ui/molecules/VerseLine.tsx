import type { ReadingSettings } from "../../application/settings/model";
import type { Verse } from "../../domain/types";

interface VerseLineProps {
  verse: Verse;
  showChapter: boolean;
  reading: ReadingSettings;
}

export function VerseLine({ verse, showChapter, reading }: VerseLineProps) {
  const Tag = reading.versePerLine ? "p" : "span";
  return (
    <>
      {verse.heading && <h4 className="verse-heading">{verse.heading}</h4>}
      <Tag className="verse">
        {reading.verseNumbers && (
          <sup className="verse__number">
            {showChapter ? `${verse.chapter}:${verse.n}` : verse.n}
          </sup>
        )}
        {verse.text}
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
