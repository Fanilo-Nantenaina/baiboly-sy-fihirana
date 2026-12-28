import { useWords } from "../../application/language/store";
import { useNavigation } from "../../application/navigation/store";
import { useShelf } from "../../application/shelf/store";
import { kindOf, type EntryKind } from "../../domain/entryKind";
import type { Entry } from "../../domain/types";
import { EmptyState } from "../molecules/EmptyState";
import { FavoriteList } from "../organisms/FavoriteList";
import { Screen } from "../templates/Screen";

const KINDS: EntryKind[] = ["hymn", "passage", "prayer"];

export function FavoritesPage() {
  const { favorites: words, pages, hymns, bible } = useWords();
  const { go, up } = useNavigation();
  const { favorites } = useShelf();
  const titles: Record<EntryKind, string> = {
    hymn: hymns.liked,
    passage: bible.liked,
    prayer: words.prayers,
  };
  const groups = KINDS.map((kind) => ({
    title: titles[kind],
    entries: favorites.filter((entry) => kindOf(entry) === kind),
  }));
  const read = (entries: Entry[], position: number) =>
    go({
      tab: "menu",
      page: "favorites",
      query: entries[position].query,
      sequence: { title: pages.favorites, entries, position },
    });
  return (
    <Screen title={pages.favorites} onBack={up} scrollKey="favorites">
      {favorites.length === 0 && <EmptyState words={words.emptyWords}>{words.empty}</EmptyState>}
      {groups.map(({ title, entries }) => (
        <FavoriteList
          key={title}
          title={title}
          entries={entries}
          onOpen={(position) => read(entries, position)}
        />
      ))}
    </Screen>
  );
}
