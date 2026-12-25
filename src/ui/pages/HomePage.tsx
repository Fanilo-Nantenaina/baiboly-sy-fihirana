import type { ReactElement } from "react";
import { useNavigation } from "../../application/navigation/store";
import { readingOf } from "../../application/plan/model";
import { usePlan } from "../../application/plan/store";
import { shownBlocks, type HomeBlock } from "../../application/settings/home";
import { useSettings } from "../../application/settings/store";
import { useShelf } from "../../application/shelf/store";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { PlanCard } from "../molecules/PlanCard";
import { SearchBar } from "../molecules/SearchBar";
import { SettingsButton } from "../molecules/SettingsButton";
import { DailyVerse } from "../organisms/DailyVerse";
import { EntryList } from "../organisms/EntryList";
import { FavoriteList } from "../organisms/FavoriteList";
import { MomentHymns } from "../organisms/MomentHymns";
import { NextSundayCard } from "../organisms/NextSundayCard";
import { AnnotationLink, CollectionLinks } from "../organisms/ShelfLinks";
import { Screen } from "../templates/Screen";

function PlannedReading() {
  const { go } = useNavigation();
  const { plan } = usePlan();
  if (!plan || plan.current === null) return null;
  const step = plan.steps[plan.current];
  return <PlanCard plan={plan} onOpen={() => go(readingOf(step))} />;
}

function Favorites() {
  const { open } = useNavigation();
  const { favorites } = useShelf();
  return (
    <FavoriteList
      title="Ankafiziko"
      entries={favorites}
      onOpen={(position) => open(favorites[position].query, { entries: favorites, position })}
    />
  );
}

function LastRead() {
  const { open } = useNavigation();
  const { history, clearHistory } = useShelf();
  return (
    <EntryList
      title="Vao novakina"
      entries={history}
      preview={8}
      onOpen={(position) => open(history[position].query)}
      action={
        <Button variant="ghost" onClick={clearHistory}>
          Fafao
        </Button>
      }
    />
  );
}

const BLOCKS: Record<HomeBlock, () => ReactElement> = {
  sunday: () => <NextSundayCard />,
  verse: () => <DailyVerse />,
  moments: () => <MomentHymns />,
  plan: () => <PlannedReading />,
  favorites: () => <Favorites />,
  collections: () => <CollectionLinks />,
  annotations: () => <AnnotationLink />,
  history: () => <LastRead />,
};

export function HomePage() {
  const { open } = useNavigation();
  const { favorites, history, collections } = useShelf();
  const { home } = useSettings().settings;
  const isNew = favorites.length + history.length + collections.length === 0;
  return (
    <Screen
      title="Baiboly sy Fihirana"
      actions={<SettingsButton />}
      toolbar={
        <div className="toolbar">
          <SearchBar value="" onSubmit={open} />
        </div>
      }
      scrollKey="home"
    >
      {isNew && (
        <Message>
          Soraty ny laharan’ny hira (452) na ny hira rehetra eo amin’ny solaitrabe (452 37 210),
          andinin-teny iray na maromaro (Jao 3:16 ; Sal 23), na teny hotadiavina.
        </Message>
      )}
      <div className="home">
        {shownBlocks(home).map((block) => (
          <div key={block} className="home__block">
            {BLOCKS[block]()}
          </div>
        ))}
      </div>
    </Screen>
  );
}
