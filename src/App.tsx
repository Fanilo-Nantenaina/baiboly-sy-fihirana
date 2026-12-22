import { useEffect, useRef, useState, type ReactElement } from "react";
import { AnnotationsProvider } from "./application/annotations/store";
import { enter } from "./application/appearance/entrance";
import { ChurchProvider, useChurch } from "./application/church/store";
import type { Tab } from "./application/navigation/model";
import { NavigationProvider, useNavigation } from "./application/navigation/store";
import { PlanProvider } from "./application/plan/store";
import { RestartProvider } from "./application/restart";
import { SettingsProvider, useSettings } from "./application/settings/store";
import { ShelfProvider } from "./application/shelf/store";
import { ToastProvider } from "./application/toast";
import { useWidget } from "./application/useWidget";
import { keepAwake } from "./infrastructure/device";
import { TabBar } from "./ui/organisms/TabBar";
import { AskPage } from "./ui/pages/AskPage";
import { BiblePage } from "./ui/pages/BiblePage";
import { HymnsPage } from "./ui/pages/HymnsPage";
import { LiturgyPage } from "./ui/pages/LiturgyPage";
import { SettingsPage } from "./ui/pages/SettingsPage";
import { SundayPage } from "./ui/pages/SundayPage";

const PAGES: Record<Tab, () => ReactElement> = {
  ask: () => <AskPage />,
  bible: () => <BiblePage />,
  hymns: () => <HymnsPage />,
  sunday: () => <SundayPage />,
  liturgy: () => <LiturgyPage />,
  settings: () => <SettingsPage />,
};

function Shell() {
  const { state, show, forget } = useNavigation();
  const { profile } = useChurch();
  const church = useRef(profile.id);
  const { settings } = useSettings();
  const { tab, query } = state.current;
  const [visited, setVisited] = useState<Tab[]>([tab]);
  if (!visited.includes(tab)) setVisited([...visited, tab]);
  const reading = query !== undefined || tab === "liturgy";
  const awake = settings.reading.keepAwake && reading;
  useEffect(() => keepAwake(awake), [awake]);
  useWidget();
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

export function App() {
  return (
    <ToastProvider>
      <RestartProvider>
        <SettingsProvider>
          <ChurchProvider>
            <ShelfProvider>
              <PlanProvider>
                <AnnotationsProvider>
                  <NavigationProvider>
                    <Shell />
                  </NavigationProvider>
                </AnnotationsProvider>
              </PlanProvider>
            </ShelfProvider>
          </ChurchProvider>
        </SettingsProvider>
      </RestartProvider>
    </ToastProvider>
  );
}
