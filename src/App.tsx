import { useMemo, useState } from "react";
import { NavigationContext, type Navigation, type Tab } from "./application/navigation";
import { useSettings } from "./application/settings";
import { TabBar } from "./ui/organisms/TabBar";
import { AskPage } from "./ui/pages/AskPage";
import { BiblePage } from "./ui/pages/BiblePage";
import { HymnsPage } from "./ui/pages/HymnsPage";
import { LiturgyPage } from "./ui/pages/LiturgyPage";
import { SettingsPage } from "./ui/pages/SettingsPage";
import { SundayPage } from "./ui/pages/SundayPage";

export function App() {
  const { settings, update } = useSettings();
  const [tab, setTab] = useState<Tab>("ask");
  const [query, setQuery] = useState("");
  const navigation = useMemo<Navigation>(
    () => ({
      tab,
      show: setTab,
      open: (next) => {
        setQuery(next);
        setTab("ask");
      },
    }),
    [tab],
  );
  return (
    <NavigationContext.Provider value={navigation}>
      <div className="app">
        {tab === "ask" && <AskPage query={query} />}
        {tab === "bible" && <BiblePage />}
        {tab === "hymns" && <HymnsPage />}
        {tab === "sunday" && (
          <SundayPage settings={settings} onSeries={(series) => update({ series })} />
        )}
        {tab === "liturgy" && <LiturgyPage />}
        {tab === "settings" && <SettingsPage settings={settings} onChange={update} />}
        <TabBar current={tab} onSelect={setTab} />
      </div>
    </NavigationContext.Provider>
  );
}
