import { useWords } from "../../application/language/store";
import type { CSSProperties } from "react";
import { useChurch } from "../../application/church/store";
import type { Tab } from "../../application/navigation/model";
import { tabsOf, type DockTab } from "../../application/navigation/tabs";
import { useUpdates } from "../../application/updates/store";
import { Icon, type IconName } from "../atoms/Icon";

const ICONS: Record<DockTab, IconName> = {
  ask: "search",
  bible: "book",
  hymns: "music",
  sunday: "sunday",
  liturgy: "church",
};

interface DockProps {
  current: Tab;
  /** Le panneau est déplié au-dessus. */
  unfolded: boolean;
  onSelect: (tab: Tab) => void;
  onUnfold: () => void;
}

/** Barre flottante : les pages de tous les jours, et le panneau de tout le reste. */
export function Dock({ current, unfolded, onSelect, onUnfold }: DockProps) {
  const words = useWords();
  const tabs = tabsOf(useChurch().profile);
  const news = useUpdates().release !== null;
  const everything = unfolded || current === "menu";
  const index = everything ? tabs.length : tabs.findIndex((tab) => tab === current);
  const style = { "--count": tabs.length + 1, "--index": index } as CSSProperties;
  return (
    <nav className="dock" aria-label={words.dock.label} style={style}>
      <i className="dock__thumb" />
      {tabs.map((tab, position) => (
        <button
          key={tab}
          type="button"
          className="dock__item"
          data-active={position === index}
          aria-current={tab === current ? "page" : undefined}
          onClick={() => onSelect(tab)}
        >
          <Icon name={ICONS[tab]} />
          <span className="dock__label">{words.tabs[tab]}</span>
        </button>
      ))}
      <button
        type="button"
        className="dock__item"
        data-active={everything}
        aria-expanded={unfolded}
        onClick={onUnfold}
      >
        <Icon name={unfolded ? "close" : "all"} />
        {news && <i className="dock__news" role="img" aria-label={words.updates.available} />}
        <span className="dock__label">{words.dock.all}</span>
      </button>
    </nav>
  );
}
