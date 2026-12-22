import type { CSSProperties } from "react";
import { useChurch } from "../../application/church/store";
import type { Tab } from "../../application/navigation/model";
import { Icon, type IconName } from "../atoms/Icon";

const TABS: { tab: Tab; label: string; icon: IconName }[] = [
  { tab: "ask", label: "Hitady", icon: "search" },
  { tab: "bible", label: "Baiboly", icon: "book" },
  { tab: "hymns", label: "Fihirana", icon: "music" },
  { tab: "sunday", label: "Alahady", icon: "calendar" },
  { tab: "liturgy", label: "Litorjia", icon: "cross" },
];

export function TabBar({ current, onSelect }: { current: Tab; onSelect: (tab: Tab) => void }) {
  const { liturgy } = useChurch().profile;
  const tabs = TABS.filter(({ tab }) => tab !== "liturgy" || liturgy);
  const index = tabs.findIndex(({ tab }) => tab === current);
  const style = { "--count": tabs.length, "--index": Math.max(index, 0) } as CSSProperties;
  return (
    <nav className="tab-bar" aria-label="Fizarana" style={style}>
      {index >= 0 && <i className="tab-bar__indicator" />}
      {tabs.map(({ tab, label, icon }) => (
        <button
          key={tab}
          type="button"
          className={tab === current ? "tab-bar__item is-active" : "tab-bar__item"}
          aria-current={tab === current ? "page" : undefined}
          onClick={() => onSelect(tab)}
        >
          <Icon name={icon} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
