import { planOutline } from "../../application/language/plan";
import { useWords } from "../../application/language/store";
import { useState } from "react";
import { useBooks } from "../../application/content/texts";
import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { usePlan } from "../../application/plan/store";
import { useShelf } from "../../application/shelf/store";
import { useKept } from "../../application/useKept";
import { useQueue } from "../../application/useQueue";
import { booksNamed, type Testament } from "../../domain/bookGroups";
import { kindOf } from "../../domain/entryKind";
import type { Book, Entry } from "../../domain/types";
import { Icon } from "../atoms/Icon";
import { ListRow } from "../molecules/ListRow";
import { RecentChips } from "../molecules/RecentChips";
import { SearchBar } from "../molecules/SearchBar";
import { BookGrid, BookPicker } from "../organisms/BookPicker";
import { FavoriteList } from "../organisms/FavoriteList";
import { ReadingQueue } from "../organisms/ReadingQueue";
import { Screen } from "../templates/Screen";
import { BookPage } from "./BookPage";
import { ReaderPage } from "./ReaderPage";

const RECENT = 4;

export function BiblePage() {
  const words = useWords();
  const { bible } = words;
  const location = useTabLocation("bible");
  const { go } = useNavigation();
  const { data: books = [], error } = useBooks();
  const { favorites, history } = useShelf();
  const { plan } = usePlan();
  const [draft, setDraft] = useState("");
  const [testament, setTestament] = useKept<Testament>("testament", "OT");
  const queue = useQueue();
  const { query } = location;
  if (query !== undefined) return <ReaderPage location={{ ...location, query }} />;
  const book = books.find((b) => b.id === location.book);
  if (book) return <BookPage book={book} chapter={location.chapter} queue={queue} />;

  const isPassage = (entry: Entry) => kindOf(entry) === "passage";
  const liked = favorites.filter(isPassage);
  const recent = history.filter(isPassage).slice(0, RECENT);
  const found = draft.trim() ? booksNamed(books, draft) : [];
  const openBook = ({ id, chapters }: Book) =>
    go({ tab: "bible", book: id, chapter: chapters === 1 ? 1 : undefined });
  const submit = (input: string) => {
    if (found.length === 1) openBook(found[0]);
    else if (input) go({ tab: "bible", query: input });
  };
  return (
    <Screen
      title={words.tabs.bible}
      flourish={bible.flourish}
      toolbar={
        <div className="toolbar">
          <SearchBar
            value=""
            placeholder={bible.placeholder}
            onChange={setDraft}
            onSubmit={submit}
          />
        </div>
      }
      error={error}
      scrollKey="books"
      footer={<ReadingQueue queue={queue} onOpen={(input) => go({ tab: "bible", query: input })} />}
    >
      {found.length > 0 ? (
        <BookGrid books={found} onSelect={openBook} />
      ) : (
        <>
          <RecentChips
            caption={bible.recent}
            empty={bible.noRecent}
            items={recent.map((entry) => ({ entry, label: entry.label }))}
            onOpen={(entry) => go({ tab: "bible", query: entry.query })}
          />
          <ul className="list">
            <ListRow
              lead={<Icon name="plan" inked />}
              title={words.pages.plan}
              detail={planOutline(plan, words.plan)}
              onSelect={() => go({ tab: "menu", page: "plan" })}
            />
          </ul>
          <BookPicker
            books={books}
            testament={testament}
            onTestament={setTestament}
            onSelect={openBook}
          />
          <FavoriteList
            title={bible.liked}
            entries={liked}
            onOpen={(position) => go({ tab: "bible", query: liked[position].query })}
          />
        </>
      )}
    </Screen>
  );
}
