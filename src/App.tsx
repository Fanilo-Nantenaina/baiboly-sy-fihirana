import { useMemo, useState, type ReactElement } from "react";
import { crossfade } from "./application/appearance/reveal";
import { NavigationContext, type Navigation, type Tab } from "./application/navigation";
import { SettingsProvider } from "./application/settings/store";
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

export function App() {
  const [tab, setTab] = useState<Tab>("ask");
  const [query, setQuery] = useState("");
  const [visited, setVisited] = useState<Tab[]>(["ask"]);
  if (!visited.includes(tab)) setVisited([...visited, tab]);
  const navigation = useMemo<Navigation>(
    () => ({
      tab,
      query,
      show: (next) => next !== tab && crossfade(() => setTab(next)),
      open: (next) =>
        crossfade(() => {
          setQuery(next);
          setTab("ask");
        }),
    }),
    [tab, query],
  );
  return (
    <SettingsProvider>
      <NavigationContext.Provider value={navigation}>
        <div className="app">
          {visited.map((page) => (
            <div key={page} className="app__page" hidden={page !== tab}>
              {PAGES[page]()}
            </div>
          ))}
          <TabBar current={tab} onSelect={navigation.show} />
        </div>
      </NavigationContext.Provider>
    </SettingsProvider>
  );
}
