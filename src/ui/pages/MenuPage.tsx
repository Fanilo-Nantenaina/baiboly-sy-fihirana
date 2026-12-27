import type { ReactElement } from "react";
import { useChurch } from "../../application/church/store";
import type { MenuEntry } from "../../application/navigation/model";
import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { api } from "../../infrastructure/api";
import { MenuList } from "../organisms/MenuList";
import { Screen } from "../templates/Screen";
import { AnnotationsPage } from "./AnnotationsPage";
import { BookletPage } from "./BookletPage";
import { CollectionPage } from "./CollectionPage";
import { CollectionsPage } from "./CollectionsPage";
import { FavoritesPage } from "./FavoritesPage";
import { HistoryPage } from "./HistoryPage";
import { PlanPage } from "./PlanPage";
import { ReaderPage } from "./ReaderPage";
import { SettingsPage } from "./SettingsPage";
import { UpdatePage } from "./UpdatePage";

const PAGES: Record<MenuEntry, () => ReactElement> = {
  plan: () => <PlanPage />,
  history: () => <HistoryPage />,
  favorites: () => <FavoritesPage />,
  collections: () => <CollectionsPage />,
  annotations: () => <AnnotationsPage />,
  update: () => <UpdatePage />,
  settings: () => <SettingsPage />,
};

export function MenuPage() {
  const location = useTabLocation("menu");
  const { up } = useNavigation();
  const { rites = [] } = useChurch().profile;
  const { query, page, collection } = location;
  const rite = rites.find(({ id }) => id === location.rite);
  if (rite) {
    const load = () => api.rite(rite.id);
    return (
      <BookletPage key={rite.id} title={rite.title} location={location} load={load} onBack={up} />
    );
  }
  if (query !== undefined) return <ReaderPage location={{ ...location, query }} />;
  if (collection !== undefined) return <CollectionPage id={collection} />;
  if (page) return PAGES[page]();
  return (
    <Screen title="Menio" scrollKey="menu">
      <MenuList />
    </Screen>
  );
}
