import { useNavigation } from "../../application/navigation/store";
import { useShelf } from "../../application/shelf/store";
import { hymnRefOf } from "../../domain/hymnEntry";
import type { Entry } from "../../domain/types";
import { EmptyState } from "../molecules/EmptyState";
import { FavoriteList } from "../organisms/FavoriteList";
import { Screen } from "../templates/Screen";

export function FavoritesPage() {
  const { go, up } = useNavigation();
  const { favorites } = useShelf();
  const groups = [
    { title: "Hira tiako", entries: favorites.filter(hymnRefOf) },
    { title: "Andinin-teny tiako", entries: favorites.filter((entry) => !hymnRefOf(entry)) },
  ];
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
          Tsindriana ny fo eo am-pamakiana, dia ho hita eto ny hira na ny andinin-teny.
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
