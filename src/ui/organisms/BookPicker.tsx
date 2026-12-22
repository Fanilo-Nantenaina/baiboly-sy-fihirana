import { groupBooks, type Testament } from "../../domain/bookGroups";
import type { Book } from "../../domain/types";
import { Button } from "../atoms/Button";
import { SegmentedControl } from "../molecules/SegmentedControl";

const TESTAMENTS: { value: Testament; label: string }[] = [
  { value: "OT", label: "Testamenta Taloha" },
  { value: "NT", label: "Testamenta Vaovao" },
];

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
  return (
    <section className="book-picker">
      <SegmentedControl
        label="Testamenta"
        segments={TESTAMENTS}
        value={testament}
        onChange={onTestament}
      />
      <div key={testament} className="reader__page" data-from="fade">
        {groupBooks(books, testament).map(({ title, books: members }) => (
          <div key={title} className="book-picker__group">
            <h3 className="summary">{title}</h3>
            <BookGrid books={members} onSelect={onSelect} />
          </div>
        ))}
      </div>
    </section>
  );
}
