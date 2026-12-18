import { useState } from "react";
import { useAsync } from "../../application/useAsync";
import { api } from "../../infrastructure/api";
import type { Book } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { ListRow } from "../molecules/ListRow";
import { NumberGrid } from "../molecules/NumberGrid";
import { PassageView } from "../organisms/PassageView";
import { Screen } from "../templates/Screen";
import { SettingsButton } from "../molecules/SettingsButton";

const TESTAMENTS = [
  { id: "OT", label: "Testamenta Taloha" },
  { id: "NT", label: "Testamenta Vaovao" },
];

function ChapterReader({
  book,
  chapter,
  onMove,
}: {
  book: Book;
  chapter: number;
  onMove: (n: number) => void;
}) {
  const passage = useAsync(() => api.chapter(book.id, chapter), [book.id, chapter]);
  return (
    <>
      {passage.data && <PassageView passage={passage.data} />}
      <div className="pager">
        <Button variant="ghost" disabled={chapter <= 1} onClick={() => onMove(chapter - 1)}>
          ‹ Toko {chapter - 1}
        </Button>
        <Button
          variant="ghost"
          disabled={chapter >= book.chapters}
          onClick={() => onMove(chapter + 1)}
        >
          Toko {chapter + 1} ›
        </Button>
      </div>
    </>
  );
}

export function BiblePage() {
  const books = useAsync(api.books, []);
  const [book, setBook] = useState<Book | null>(null);
  const [chapter, setChapter] = useState<number | null>(null);
  const back = chapter !== null ? () => setChapter(null) : book ? () => setBook(null) : undefined;
  return (
    <Screen
      title={book?.name ?? "Baiboly"}
      onBack={back}
      actions={<SettingsButton />}
      error={books.error}
    >
      {!book &&
        TESTAMENTS.map((testament) => (
          <section key={testament.id}>
            <Heading level={3}>{testament.label}</Heading>
            <ul className="list">
              {books.data
                ?.filter((b) => b.testament === testament.id)
                .map((b) => (
                  <ListRow key={b.id} title={b.name} detail={b.title} onSelect={() => setBook(b)} />
                ))}
            </ul>
          </section>
        ))}
      {book && chapter === null && (
        <NumberGrid count={book.chapters} label={(n) => `Toko ${n}`} onSelect={setChapter} />
      )}
      {book && chapter !== null && (
        <ChapterReader book={book} chapter={chapter} onMove={setChapter} />
      )}
    </Screen>
  );
}
