import { useEffect, useState } from "react";
import { morphFrom } from "../../application/appearance/reveal";
import { useNavigation } from "../../application/navigation/store";
import { chapterName, extendRange, rangeLabel, type VerseRange } from "../../domain/chapters";
import type { Queue } from "../../application/useQueue";
import type { Book } from "../../domain/types";
import { NumberGrid } from "../molecules/NumberGrid";
import { SettingsButton } from "../molecules/SettingsButton";
import { TitleBadge } from "../molecules/TitleBadge";
import { ReadingQueue } from "../organisms/ReadingQueue";
import { VersePicker } from "../organisms/VersePicker";
import { Screen } from "../templates/Screen";

interface BookPageProps {
  book: Book;
  chapter?: number;
  queue: Queue;
}

export function BookPage({ book, chapter, queue }: BookPageProps) {
  const { go, up } = useNavigation();
  const [range, setRange] = useState<VerseRange | null>(null);
  useEffect(() => setRange(null), [book.id, chapter]);
  const place = { tab: "bible", book: book.id } as const;
  const chapters = Array.from({ length: book.chapters }, (_, index) => index + 1);
  const read = (query: string) => go({ ...place, chapter, query });
  const chooseNext = () => {
    setRange(null);
    go({ tab: "bible" });
  };
  const whole = `${book.name} ${chapter}`;
  const chosen = range && chapter !== undefined ? rangeLabel(book.name, chapter, range) : null;
  return (
    <Screen
      title={book.name}
      onBack={up}
      actions={<SettingsButton />}
      scrollKey={`${book.id} ${chapter ?? ""}`}
      footer={<ReadingQueue queue={queue} chosen={chosen} onAdded={chooseNext} onOpen={read} />}
    >
      <TitleBadge
        name={book.name}
        mark={chapter}
        subtitle={book.title === book.name ? undefined : book.title}
      />
      {chapter === undefined ? (
        <>
          <p className="picker-hint">Safidio ny toko.</p>
          <NumberGrid
            numbers={chapters}
            label={chapterName}
            onSelect={(n, element) => {
              morphFrom(element);
              go({ ...place, chapter: n });
            }}
          />
        </>
      ) : (
        <VersePicker
          book={book.name}
          chapter={chapter}
          range={range}
          onSelect={(n) => setRange(extendRange(range, n))}
          onWhole={() => read(queue.take(whole))}
          onAddWhole={() => {
            queue.add(whole);
            chooseNext();
          }}
        />
      )}
    </Screen>
  );
}
