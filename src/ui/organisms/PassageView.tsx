import { useAnnotations } from "../../application/annotations/store";
import { useSettings } from "../../application/settings/store";
import type { Selection } from "../../application/useSelection";
import { blocksOf, type Block } from "../../domain/pageLayout";
import type { Passage, Verse } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { VerseText } from "../molecules/VerseText";

interface PassageViewProps {
  passage: Passage;
  selection: Selection;
  onOpen: (query: string) => void;
}

function verseByVerse(verses: Verse[]): Block[] {
  return verses.map((verse) => ({
    kind: "paragraph",
    heading: verse.heading,
    segments: [{ verse, text: verse.text, start: 0, opens: true, closes: true }],
  }));
}

export function PassageView({ passage, selection, onOpen }: PassageViewProps) {
  const { reading } = useSettings().settings;
  const { on } = useAnnotations();
  const { book, book_name, chapter, label, verses } = passage;
  const spansChapters = verses.some((verse) => verse.chapter !== chapter);
  const wholeChapter = `${book_name} ${chapter}`;
  const blocks = reading.bookLayout ? blocksOf(verses) : verseByVerse(verses);
  return (
    <article className={reading.bookLayout ? "passage passage--book" : "passage"}>
      <Heading level={2}>{label}</Heading>
      {blocks.map(({ kind, heading, segments }, index) => (
        <div key={index}>
          {heading && <h4 className="verse-heading">{heading}</h4>}
          <p className={`verse-block verse-block--${kind}`}>
            {segments.map(({ verse, ...segment }) => {
              const id = { book, chapter: verse.chapter, n: verse.n };
              return (
                <VerseText
                  key={`${verse.chapter}:${verse.n}`}
                  verse={verse}
                  {...segment}
                  showChapter={spansChapters}
                  reading={reading}
                  selected={selection.has(id)}
                  onOpen={onOpen}
                  annotation={on(id)}
                  onToggle={() => selection.toggle(id)}
                  onNote={() => selection.annotating.annotate([id])}
                />
              );
            })}
          </p>
        </div>
      ))}
      {label !== wholeChapter && (
        <Button variant="ghost" onClick={() => onOpen(wholeChapter)}>
          Vakio manontolo ny toko {chapter}
        </Button>
      )}
    </article>
  );
}
