import { useWords } from "../../application/language/store";
import { groupBooks, type Testament } from "../../domain/bookGroups";
import type { Book } from "../../domain/types";
import { Button } from "../atoms/Button";
import { SegmentedControl, segmentsOf } from "../molecules/SegmentedControl";

const TESTAMENTS: Testament[] = ["OT", "NT"];

interface BookGridProps {
  books: Book[];
  onSelect: (book: Book) => void;
}

export function BookGrid({ books, onSelect }: BookGridProps) {
  return (
    <div className="book-grid">
      {books.map((book) => (
        <Button key={book.id} variant="chip" onClick={() => onSelect(book)}>
          {book.name}
        </Button>
      ))}
    </div>
  );
}

interface BookPickerProps extends BookGridProps {
  testament: Testament;
  onTestament: (testament: Testament) => void;
}

export function BookPicker({ books, testament, onTestament, onSelect }: BookPickerProps) {
  const { bible } = useWords();
  return (
    <section className="book-picker">
      <SegmentedControl
        label={bible.testament}
        segments={segmentsOf(TESTAMENTS, bible.testaments)}
        value={testament}
        onChange={onTestament}
      />
      <div key={testament} className="reader__page" data-from="fade">
        {groupBooks(books, testament).map(({ id, books: members }) => (
          <div key={id} className="book-picker__group">
            <h3 className="summary">{bible.groups[id]}</h3>
            <BookGrid books={members} onSelect={onSelect} />
          </div>
        ))}
      </div>
    </section>
  );
}
