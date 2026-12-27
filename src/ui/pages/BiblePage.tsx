import { useState } from "react";
import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { outline } from "../../application/plan/model";
import { usePlan } from "../../application/plan/store";
import { useShelf } from "../../application/shelf/store";
import { useAsync } from "../../application/useAsync";
import { useKept } from "../../application/useKept";
import { useQueue } from "../../application/useQueue";
import { booksNamed, type Testament } from "../../domain/bookGroups";
import { hymnRefOf } from "../../domain/hymnEntry";
import type { Book, Entry } from "../../domain/types";
import { api } from "../../infrastructure/api";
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
  const location = useTabLocation("bible");
  const { go } = useNavigation();
  const { data: books = [], error } = useAsync(api.books, []);
  const { favorites, history } = useShelf();
  const { plan } = usePlan();
  const [draft, setDraft] = useState("");
  const [testament, setTestament] = useKept<Testament>("testament", "OT");
  const queue = useQueue();
  const { query } = location;
  if (query !== undefined) return <ReaderPage location={{ ...location, query }} />;
  const book = books.find((b) => b.id === location.book);
  if (book) return <BookPage book={book} chapter={location.chapter} queue={queue} />;

  const isPassage = (entry: Entry) => hymnRefOf(entry) === null;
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
      title="Baiboly"
      flourish="Fanilon’ny tongotro"
      toolbar={
        <div className="toolbar">
          <SearchBar
            value=""
            placeholder="Boky, Jao 3:16, na teny"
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
            caption="Novakina farany"
            empty="Mbola tsy nisy novakinao"
            items={recent.map((entry) => ({ entry, label: entry.label }))}
            onOpen={(entry) => go({ tab: "bible", query: entry.query })}
          />
          <ul className="list">
            <ListRow
              lead={<Icon name="plan" inked />}
              title="Drafitra famakiana"
              detail={outline(plan)}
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
            title="Andinin-teny tiako"
            entries={liked}
            onOpen={(position) => go({ tab: "bible", query: liked[position].query })}
          />
        </>
      )}
    </Screen>
  );
}
