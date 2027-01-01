import { useWords } from "../../application/language/store";
import type { CSSProperties } from "react";
import type { MenuItem } from "../../application/navigation/useMenu";
import { Icon, type IconName } from "../atoms/Icon";
import { Landscape } from "../art/Landscape";

const ICONS: Record<MenuItem["id"], IconName> = {
  service: "church",
  lectionary: "calendar",
  prayers: "prayer",
  rite: "candle",
  rites: "candle",
  plan: "plan",
  history: "history",
  favorites: "heart",
  collections: "list",
  annotations: "marker",
  settings: "settings",
  update: "update",
  about: "about",
};

interface MenuTileProps {
  item: MenuItem;
  rank: number;
  onSelect: () => void;
}

export function MenuTile({ item, rank, onSelect }: MenuTileProps) {
  const { updates } = useWords();
  const { id, title, detail, count, progress, news } = item;
  const style = { "--rank": rank, "--progress": progress } as CSSProperties;
  const illustrated = id === "service";
  return (
    <button type="button" className="menu-tile" data-id={id} style={style} onClick={onSelect}>
      {illustrated && <Landscape />}
      {!illustrated && (
        <span className="menu-tile__top">
          <Icon name={ICONS[id]} inked />
          {!!count && <span className="menu-tile__count">{count}</span>}
          {news && <i className="menu-tile__news" role="img" aria-label={updates.available} />}
        </span>
      )}
      <span className="menu-tile__title">{title}</span>
      {detail && <span className="menu-tile__detail">{detail}</span>}
      {progress !== undefined && <i className="menu-tile__progress" />}
    </button>
  );
}
