import { memo, useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { AnnotationsProvider } from "./application/annotations/store";
import { restoreChrome } from "./application/appearance/chrome";
import { enter } from "./application/appearance/entrance";
import { ChurchProvider, useChurch } from "./application/church/store";
import { isReading, isRoot, type Location, type Tab } from "./application/navigation/model";
import { forgetSession } from "./application/navigation/session";
import {
  NavigationProvider,
  PlaceContext,
  useNavigation,
  useNavigationState,
} from "./application/navigation/store";
import { openingTab } from "./application/navigation/tabs";
import { useArrivalFocus } from "./application/navigation/useArrivalFocus";
import { useVisited } from "./application/navigation/useVisited";
import { PlanProvider } from "./application/plan/store";
import { HAS_ARRIVALS } from "./application/platform";
import { RestartProvider } from "./application/restart";
import { SettingsProvider, useSettings } from "./application/settings/store";
import { ShelfProvider } from "./application/shelf/store";
import { ToastProvider } from "./application/toast";
import { UpdatesProvider } from "./application/updates/store";
import { useAwake } from "./application/useAwake";
import { useDestination } from "./application/useDestination";
import { useFailures } from "./application/useFailures";
import { useFragileNotice } from "./application/useFragileNotice";
import { useOutside } from "./application/useOutside";
import { ArrivalNotice } from "./ui/organisms/ArrivalNotice";
import { Dock } from "./ui/organisms/Dock";
import { MenuPanel } from "./ui/organisms/MenuPanel";
import { Overture } from "./ui/organisms/Overture";
import { StartPanel } from "./ui/organisms/StartPanel";
import { AskPage } from "./ui/pages/AskPage";
import { BiblePage } from "./ui/pages/BiblePage";
import { HymnsPage } from "./ui/pages/HymnsPage";
import { LiturgyPage } from "./ui/pages/LiturgyPage";
import { MenuPage } from "./ui/pages/MenuPage";
import { SundayPage } from "./ui/pages/SundayPage";
import { Boundary } from "./ui/templates/Boundary";

const PAGES: Record<Tab, () => ReactElement> = {
  ask: () => <AskPage />,
  bible: () => <BiblePage />,
  hymns: () => <HymnsPage />,
  sunday: () => <SundayPage />,
  liturgy: () => <LiturgyPage />,
  menu: () => <MenuPage />,
};

const ROOTS = Object.fromEntries(Object.keys(PAGES).map((tab) => [tab, { tab }])) as Record<
  Tab,
  Location
>;

/** Une page ne se redessine que si son propre lieu change, pas à chaque pas fait ailleurs. */
const TabPage = memo(function TabPage({ place }: { place: Location }) {
  const { replace } = useNavigation();
  const { tab } = place;
  return (
    <PlaceContext.Provider value={place}>
      <Boundary place={place} onLeave={isRoot(place) ? undefined : () => replace({ tab })}>
        {PAGES[tab]()}
      </Boundary>
    </PlaceContext.Provider>
  );
});

function Shell() {
  const { show, forget } = useNavigation();
  const state = useNavigationState();
  const { profile } = useChurch();
  const church = useRef(profile.id);
  const { settings } = useSettings();
  const { tab } = state.current;
  const [unfolded, setUnfolded] = useState(false);
  const [opened, setOpened] = useState(false);
  const visited = useVisited(state.current, profile.id);
  useAwake(settings.reading.keepAwake && (isReading(state.current) || tab === "liturgy"));
  useOutside();
  useArrivalFocus(state.current);
  useDestination();
  useFragileNotice();
  useEffect(() => {
    enter().finally(() => setOpened(true));
  }, []);
  useEffect(() => {
    setUnfolded(false);
    restoreChrome();
  }, [state.current]);
  useEffect(() => {
    if (church.current === profile.id) return;
    church.current = profile.id;
    forget();
  }, [profile.id]);
  return (
    <div className="app">
      {!opened && <Overture />}
      {visited.map(({ tab: page, church }) => (
        <div key={`${page} ${church}`} className="app__page" hidden={page !== tab} inert={unfolded}>
          <TabPage place={state.byTab[page] ?? ROOTS[page]} />
        </div>
      ))}
      {HAS_ARRIVALS && <ArrivalNotice />}
      <MenuPanel open={unfolded} onClose={() => setUnfolded(false)} />
      <Dock
        current={tab}
        unfolded={unfolded}
        onSelect={(next) => {
          setUnfolded(false);
          show(next);
        }}
        onUnfold={() => setUnfolded(!unfolded)}
      />
      <StartPanel ready={opened} />
    </div>
  );
}

function Navigation({ children }: { children: ReactNode }) {
  const { start } = useSettings().settings;
  const { profile } = useChurch();
  return (
    <NavigationProvider start={(last) => openingTab(start, profile, last)}>
      {children}
    </NavigationProvider>
  );
}

/** Autour de tout le reste : même l’ouverture peut échouer. */
function Failures({ children }: { children: ReactNode }) {
  useFailures();
  const startOver = () => {
    forgetSession();
    location.reload();
  };
  return <Boundary onLeave={startOver}>{children}</Boundary>;
}

export function App() {
  return (
    <ToastProvider>
      <Failures>
        <UpdatesProvider>
          <RestartProvider>
            <SettingsProvider>
              <ChurchProvider>
                <ShelfProvider>
                  <PlanProvider>
                    <AnnotationsProvider>
                      <Navigation>
                        <Shell />
                      </Navigation>
                    </AnnotationsProvider>
                  </PlanProvider>
                </ShelfProvider>
              </ChurchProvider>
            </SettingsProvider>
          </RestartProvider>
        </UpdatesProvider>
      </Failures>
    </ToastProvider>
  );
}
