import { CONTENT_LANGUAGE } from "../../domain/language";
import { useWords } from "../../application/language/store";
import { useEffect, useRef } from "react";
import { useAnnotations } from "../../application/annotations/store";
import { bring } from "../../application/scrolling";
import { useSettings } from "../../application/settings/store";
import type { Selection } from "../../application/useSelection";
import { blocksOf, sectionsOf, type Block } from "../../domain/pageLayout";
import type { Passage, Verse } from "../../domain/types";
import { Button } from "../atoms/Button";
import { TitleBadge } from "../molecules/TitleBadge";
import { VerseText } from "../molecules/VerseText";

interface PassageViewProps {
  passage: Passage;
  selection: Selection;
  focus?: number;
  onPeek: (query: string) => void;
  onWhole: (query: string, verse: number) => void;
}

function verseByVerse(verses: Verse[]): Block[] {
  return verses.map((verse) => ({
    kind: "paragraph",
    heading: verse.heading,
    segments: [{ verse, text: verse.text, start: 0, opens: true, closes: true }],
  }));
}

export function PassageView({ passage, selection, focus, onPeek, onWhole }: PassageViewProps) {
  const { bible } = useWords();
  const { reading } = useSettings().settings;
  const { on } = useAnnotations();
  const page = useRef<HTMLElement>(null);
  const { book, book_name, chapter, label, verses } = passage;
  const spansChapters = verses.some((verse) => verse.chapter !== chapter);
  const wholeChapter = `${book_name} ${chapter}`;
  const blocks = reading.bookLayout ? blocksOf(verses) : verseByVerse(verses);
  useEffect(() => {
    if (focus === undefined) return;
    const verse = page.current?.querySelector<HTMLElement>("[data-focused=true]");
    if (verse) bring(verse, "center");
  }, [focus, label]);
  return (
    <article
      className={reading.bookLayout ? "passage passage--book" : "passage"}
      ref={page}
      lang={CONTENT_LANGUAGE}
    >
      <h2 className="visually-hidden">{label}</h2>
      <TitleBadge name={book_name} mark={label.slice(book_name.length + 1)} />
      {sectionsOf(blocks).map(({ heading, blocks: members }, section) => (
        <div key={section}>
          {heading && <h3 className="summary">{heading}</h3>}
          <div className="passage__text">
            {members.map(({ kind, segments }, index) => (
              <p key={index} className={`verse-block verse-block--${kind}`}>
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
                      focused={verse.n === focus}
                      onOpen={onPeek}
                      annotation={on(id)}
                      onToggle={() => selection.toggle(id)}
                      onNote={() => selection.annotating.annotate([id])}
                    />
                  );
                })}
              </p>
            ))}
          </div>
        </div>
      ))}
      {label !== wholeChapter && (
        <Button
          variant="chip"
          className="button--wide"
          onClick={() => onWhole(wholeChapter, verses[0].n)}
        >
          {bible.openChapter(chapter)}
        </Button>
      )}
    </article>
  );
}
