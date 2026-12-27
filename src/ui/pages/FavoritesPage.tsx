import { useNavigation } from "../../application/navigation/store";
import { useShelf } from "../../application/shelf/store";
import { kindOf, type EntryKind } from "../../domain/entryKind";
import type { Entry } from "../../domain/types";
import { EmptyState } from "../molecules/EmptyState";
import { FavoriteList } from "../organisms/FavoriteList";
import { Screen } from "../templates/Screen";

const GROUPS: { kind: EntryKind; title: string }[] = [
  { kind: "hymn", title: "Hira tiako" },
  { kind: "passage", title: "Andinin-teny tiako" },
  { kind: "prayer", title: "Vavaka tiako" },
];

export function FavoritesPage() {
  const { go, up } = useNavigation();
  const { favorites } = useShelf();
  const groups = GROUPS.map(({ kind, title }) => ({
    title,
    entries: favorites.filter((entry) => kindOf(entry) === kind),
  }));
  const read = (entries: Entry[], position: number) =>
    go({
      tab: "menu",
      page: "favorites",
      query: entries[position].query,
      sequence: { title: "Ankafiziko", entries, position },
    });
  return (
    <Screen title="Ankafiziko" onBack={up} scrollKey="favorites">
      {favorites.length === 0 && (
        <EmptyState words="Ho an’ny fonao">
          Tsindriana ny fo eo am-pamakiana, dia ho hita eto ny hira, ny andinin-teny na ny vavaka.
        </EmptyState>
      )}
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
