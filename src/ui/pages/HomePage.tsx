import { useWords } from "../../application/language/store";
import type { ReactElement } from "react";
import { useNavigation } from "../../application/navigation/store";
import { readingOf } from "../../application/plan/model";
import { usePlan } from "../../application/plan/store";
import { HAS_ARRIVALS } from "../../application/platform";
import { shownBlocks, type HomeBlock } from "../../application/settings/home";
import { useSettings } from "../../application/settings/store";
import { useShelf } from "../../application/shelf/store";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { PlanCard } from "../molecules/PlanCard";
import { SearchBar } from "../molecules/SearchBar";
import { DailyVerse } from "../organisms/DailyVerse";
import { DevotionCard } from "../organisms/DevotionCard";
import { EntryList } from "../organisms/EntryList";
import { FavoriteList } from "../organisms/FavoriteList";
import { HomeHero } from "../organisms/HomeHero";
import { InstallNotice } from "../organisms/InstallNotice";
import { MomentHymns } from "../organisms/MomentHymns";
import { NextSundayCard } from "../organisms/NextSundayCard";
import { AnnotationLink, CollectionLinks } from "../organisms/ShelfLinks";
import { UpdateNotice } from "../organisms/UpdateNotice";
import { Screen } from "../templates/Screen";

function PlannedReading() {
  const { go } = useNavigation();
  const { plan } = usePlan();
  if (!plan || plan.current === null) return null;
  const step = plan.steps[plan.current];
  return <PlanCard plan={plan} onOpen={() => go(readingOf(step))} />;
}

function Favorites() {
  const { pages } = useWords();
  const { open } = useNavigation();
  const { favorites } = useShelf();
  return (
    <FavoriteList
      title={pages.favorites}
      entries={favorites}
      onOpen={(position) => open(favorites[position].query, { entries: favorites, position })}
    />
  );
}

function LastRead() {
  const { pages, actions } = useWords();
  const { open } = useNavigation();
  const { history, clearHistory } = useShelf();
  return (
    <EntryList
      title={pages.history}
      entries={history}
      preview={8}
      onOpen={(position) => open(history[position].query)}
      action={
        <Button variant="ghost" onClick={clearHistory}>
          {actions.erase}
        </Button>
      }
    />
  );
}

const BLOCKS: Record<HomeBlock, () => ReactElement> = {
  sunday: () => <NextSundayCard />,
  verse: () => <DailyVerse />,
  devotion: () => <DevotionCard />,
  moments: () => <MomentHymns />,
  plan: () => <PlannedReading />,
  favorites: () => <Favorites />,
  collections: () => <CollectionLinks />,
  annotations: () => <AnnotationLink />,
  history: () => <LastRead />,
};

export function HomePage() {
  const { home: words } = useWords();
  const { open } = useNavigation();
  const { favorites, history, collections } = useShelf();
  const { home } = useSettings().settings;
  const isNew = favorites.length + history.length + collections.length === 0;
  return (
    <Screen title="Baiboly sy Fihirana" bare scrollKey="home">
      <HomeHero />
      <div className="home__search">
        <SearchBar value="" onSubmit={open} />
      </div>
      {isNew && <Message>{words.help}</Message>}
      <div className="home">
        <UpdateNotice />
        {HAS_ARRIVALS && <InstallNotice />}
        {shownBlocks(home).map((block) => (
          <div key={block} className="home__block">
            {BLOCKS[block]()}
          </div>
        ))}
      </div>
    </Screen>
  );
}
