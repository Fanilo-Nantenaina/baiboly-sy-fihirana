import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { AnnotationsProvider } from "./application/annotations/store";
import { enter } from "./application/appearance/entrance";
import { ChurchProvider, useChurch } from "./application/church/store";
import type { Tab } from "./application/navigation/model";
import { NavigationProvider, useNavigation } from "./application/navigation/store";
import { openingTab } from "./application/navigation/tabs";
import { PlanProvider } from "./application/plan/store";
import { RestartProvider } from "./application/restart";
import { SettingsProvider, useSettings } from "./application/settings/store";
import { ShelfProvider } from "./application/shelf/store";
import { ToastProvider } from "./application/toast";
import { UpdatesProvider } from "./application/updates/store";
import { useDestination } from "./application/useDestination";
import { useOutside } from "./application/useOutside";
import { keepAwake } from "./infrastructure/device";
import { TabBar } from "./ui/organisms/TabBar";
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
  const { tab, query, service, rite } = state.current;
  const [visited, setVisited] = useState<Tab[]>([tab]);
  if (!visited.includes(tab)) setVisited([...visited, tab]);
  const reading = [query, service, rite].some((place) => place !== undefined) || tab === "liturgy";
  const awake = settings.reading.keepAwake && reading;
  useEffect(() => keepAwake(awake), [awake]);
  useOutside();
  useDestination();
  useEffect(() => {
    enter();
  }, []);
  useEffect(() => {
    if (church.current === profile.id) return;
    church.current = profile.id;
    setVisited([tab]);
    forget();
  }, [profile.id]);
  return (
    <div className="app">
      {visited.map((page) => (
        <div key={page} className="app__page" hidden={page !== tab}>
          {PAGES[page]()}
        </div>
      ))}
      <TabBar current={tab} onSelect={show} />
    </div>
  );
}

function Navigation({ children }: { children: ReactNode }) {
  const { start } = useSettings().settings;
  const { profile } = useChurch();
  return <NavigationProvider start={openingTab(start, profile)}>{children}</NavigationProvider>;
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
