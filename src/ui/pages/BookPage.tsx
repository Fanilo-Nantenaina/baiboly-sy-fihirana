import { useEffect, useState } from "react";
import { morphFrom } from "../../application/appearance/reveal";
import { useNavigation } from "../../application/navigation/store";
import { chapterName, extendRange, rangeLabel, type VerseRange } from "../../domain/chapters";
import type { Book } from "../../domain/types";
import { Button } from "../atoms/Button";
import { NumberGrid } from "../molecules/NumberGrid";
import { SettingsButton } from "../molecules/SettingsButton";
import { TitleBadge } from "../molecules/TitleBadge";
import { VersePicker } from "../organisms/VersePicker";
import { Screen } from "../templates/Screen";

interface BookPageProps {
  book: Book;
  chapter?: number;
}

export function BookPage({ book, chapter }: BookPageProps) {
  const { go, up } = useNavigation();
  const [range, setRange] = useState<VerseRange | null>(null);
  useEffect(() => setRange(null), [book.id, chapter]);
  const place = { tab: "bible", book: book.id } as const;
  const chapters = Array.from({ length: book.chapters }, (_, index) => index + 1);
  const read = (query: string) => go({ ...place, chapter, query });
  const chosen = range && chapter !== undefined && rangeLabel(book.name, chapter, range);
  return (
    <Screen
      title={book.name}
      onBack={up}
      actions={<SettingsButton />}
      scrollKey={`${book.id} ${chapter ?? ""}`}
      footer={
        <div className="choice-bar" data-visible={!!chosen} inert={!chosen}>
          <Button className="button--wide" onClick={() => chosen && read(chosen)}>
            Sokafy ny {chosen}
          </Button>
        </div>
      }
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
          onWhole={() => read(`${book.name} ${chapter}`)}
        />
      )}
    </Screen>
  );
}
