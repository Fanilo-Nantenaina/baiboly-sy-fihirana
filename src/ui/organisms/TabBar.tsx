import type { CSSProperties } from "react";
import { useChurch } from "../../application/church/store";
import type { Tab } from "../../application/navigation/model";
import { barOf } from "../../application/navigation/tabs";
import { useUpdates } from "../../application/updates/store";
import { Icon, type IconName } from "../atoms/Icon";

const ICONS: Record<Tab, IconName> = {
  ask: "search",
  bible: "book",
  hymns: "music",
  sunday: "calendar",
  liturgy: "cross",
  menu: "menu",
};

export function TabBar({ current, onSelect }: { current: Tab; onSelect: (tab: Tab) => void }) {
  const tabs = barOf(useChurch().profile);
  const news = useUpdates().release !== null;
  const index = tabs.findIndex(({ tab }) => tab === current);
  const style = { "--count": tabs.length, "--index": index } as CSSProperties;
  return (
    <nav className="tab-bar" aria-label="Fizarana" style={style}>
      <i className="tab-bar__indicator" />
      {tabs.map(({ tab, label }) => (
        <button
          key={tab}
          type="button"
          className={tab === current ? "tab-bar__item is-active" : "tab-bar__item"}
          aria-current={tab === current ? "page" : undefined}
          onClick={() => onSelect(tab)}
        >
          <Icon name={ICONS[tab]} />
          {tab === "menu" && news && (
            <i className="tab-bar__news" role="img" aria-label="Misy kinova vaovao" />
          )}
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
