import type { Tab } from "../../application/navigation";
import { Icon, type IconName } from "../atoms/Icon";

const TABS: { tab: Tab; label: string; icon: IconName }[] = [
  { tab: "ask", label: "Hitady", icon: "search" },
  { tab: "bible", label: "Baiboly", icon: "book" },
  { tab: "hymns", label: "Fihirana", icon: "music" },
  { tab: "sunday", label: "Alahady", icon: "calendar" },
  { tab: "liturgy", label: "Litorjia", icon: "cross" },
];

export function TabBar({ current, onSelect }: { current: Tab; onSelect: (tab: Tab) => void }) {
  return (
    <nav className="tab-bar" aria-label="Fizarana">
      {TABS.map(({ tab, label, icon }) => (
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
