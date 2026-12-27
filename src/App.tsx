import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { AnnotationsProvider } from "./application/annotations/store";
import { restoreChrome } from "./application/appearance/chrome";
import { enter } from "./application/appearance/entrance";
import { ChurchProvider, useChurch } from "./application/church/store";
import { isReading, type Tab } from "./application/navigation/model";
import { NavigationProvider, useNavigation } from "./application/navigation/store";
import { openingTab } from "./application/navigation/tabs";
import { TabScope } from "./application/navigation/useScrollMemory";
import { PlanProvider } from "./application/plan/store";
import { RestartProvider } from "./application/restart";
import { SettingsProvider, useSettings } from "./application/settings/store";
import { ShelfProvider } from "./application/shelf/store";
import { ToastProvider } from "./application/toast";
import { UpdatesProvider } from "./application/updates/store";
import { useDestination } from "./application/useDestination";
import { useOutside } from "./application/useOutside";
import { HAS_ARRIVALS } from "./infrastructure/arrivals";
import { keepAwake } from "./infrastructure/device";
import { ArrivalNotice } from "./ui/organisms/ArrivalNotice";
import { Dock } from "./ui/organisms/Dock";
import { MenuPanel } from "./ui/organisms/MenuPanel";
import { Overture } from "./ui/organisms/Overture";
import { AskPage } from "./ui/pages/AskPage";
import { BiblePage } from "./ui/pages/BiblePage";
import { HymnsPage } from "./ui/pages/HymnsPage";
import { LiturgyPage } from "./ui/pages/LiturgyPage";
import { MenuPage } from "./ui/pages/MenuPage";
import { SundayPage } from "./ui/pages/SundayPage";

const PAGES: Record<Tab, () => ReactElement> = {
  ask: () => <AskPage />,
  bible: () => <BiblePage />,
  hymns: () => <HymnsPage />,
  sunday: () => <SundayPage />,
  liturgy: () => <LiturgyPage />,
  menu: () => <MenuPage />,
};

function Shell() {
  const { state, show, forget } = useNavigation();
  const { profile } = useChurch();
  const church = useRef(profile.id);
  const { settings } = useSettings();
  const { tab } = state.current;
  const [unfolded, setUnfolded] = useState(false);
  const [opened, setOpened] = useState(false);
  const [visited, setVisited] = useState<Tab[]>([tab]);
  if (!visited.includes(tab)) setVisited([...visited, tab]);
  const awake = settings.reading.keepAwake && (isReading(state.current) || tab === "liturgy");
  useEffect(() => keepAwake(awake), [awake]);
  useOutside();
  useDestination();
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
    setVisited([tab]);
    forget();
  }, [profile.id]);
  return (
    <div className="app">
      {!opened && <Overture />}
      {visited.map((page) => (
        <div key={page} className="app__page" hidden={page !== tab}>
          <TabScope value={page}>{PAGES[page]()}</TabScope>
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

export function App() {
  return (
    <ToastProvider>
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
    </ToastProvider>
  );
}
