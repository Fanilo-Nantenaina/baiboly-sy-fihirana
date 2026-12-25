import type { CSSProperties } from "react";
import { useChurch } from "../../application/church/store";
import type { Tab } from "../../application/navigation/model";
import { tabsOf } from "../../application/navigation/tabs";
import { Icon, type IconName } from "../atoms/Icon";

const ICONS: Record<Tab, IconName> = {
  ask: "search",
  bible: "book",
  hymns: "music",
  sunday: "calendar",
  liturgy: "cross",
  settings: "settings",
};

export function TabBar({ current, onSelect }: { current: Tab; onSelect: (tab: Tab) => void }) {
  const tabs = tabsOf(useChurch().profile);
  const index = tabs.findIndex(({ tab }) => tab === current);
  const style = { "--count": tabs.length, "--index": Math.max(index, 0) } as CSSProperties;
  return (
    <nav className="tab-bar" aria-label="Fizarana" style={style}>
      {index >= 0 && <i className="tab-bar__indicator" />}
      {tabs.map(({ tab, label }) => (
        <button
          key={tab}
          type="button"
          className={tab === current ? "tab-bar__item is-active" : "tab-bar__item"}
          aria-current={tab === current ? "page" : undefined}
          onClick={() => onSelect(tab)}
        >
          <Icon name={ICONS[tab]} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
