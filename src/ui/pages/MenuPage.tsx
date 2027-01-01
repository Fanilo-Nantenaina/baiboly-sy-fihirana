import type { ReactElement } from "react";
import { loadRite } from "../../application/church/readings";
import { useChurch } from "../../application/church/store";
import type { MenuEntry } from "../../application/navigation/model";
import { useNavigation, usePlace } from "../../application/navigation/store";
import { AboutPage } from "./AboutPage";
import { AnnotationsPage } from "./AnnotationsPage";
import { BookletPage } from "./BookletPage";
import { CollectionPage } from "./CollectionPage";
import { CollectionsPage } from "./CollectionsPage";
import { FavoritesPage } from "./FavoritesPage";
import { HistoryPage } from "./HistoryPage";
import { LectionaryPage } from "./LectionaryPage";
import { PlanPage } from "./PlanPage";
import { PrayersPage } from "./PrayersPage";
import { ReaderPage } from "./ReaderPage";
import { RitesPage } from "./RitesPage";
import { SettingsPage } from "./SettingsPage";
import { UpdatePage } from "./UpdatePage";

const PAGES: Record<MenuEntry, () => ReactElement> = {
  lectionary: () => <LectionaryPage />,
  prayers: () => <PrayersPage />,
  rites: () => <RitesPage />,
  plan: () => <PlanPage />,
  history: () => <HistoryPage />,
  favorites: () => <FavoritesPage />,
  collections: () => <CollectionsPage />,
  annotations: () => <AnnotationsPage />,
  update: () => <UpdatePage />,
  settings: () => <SettingsPage />,
  about: () => <AboutPage />,
};

export function MenuPage() {
  const location = usePlace();
  const { up } = useNavigation();
  const { id: church, rites = [] } = useChurch().profile;
  const { query, page = "settings", collection } = location;
  const rite = rites.find(({ id }) => id === location.rite);
  if (rite) {
    const load = () => loadRite(rite.id);
    return (
      <BookletPage
        key={rite.id}
        title={rite.title}
        location={location}
        load={load}
        prepared={`${church}.${rite.id}`}
        onBack={up}
      />
    );
  }
  if (query !== undefined) return <ReaderPage location={{ ...location, query }} />;
  if (collection !== undefined) return <CollectionPage id={collection} />;
  return PAGES[page]();
}
