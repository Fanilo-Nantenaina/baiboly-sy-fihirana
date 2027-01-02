import type { ReactNode } from "react";

interface ListRowProps {
  lead?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  /** En face du titre, au bout de la ligne. */
  aside?: ReactNode;
  trailing?: ReactNode;
  onSelect: () => void;
}

export function ListRow({ lead, title, detail, aside, trailing, onSelect }: ListRowProps) {
  return (
    <li className="list-item">
      <button type="button" className="list-row" onClick={onSelect}>
        {lead !== undefined && <span className="list-row__lead">{lead}</span>}
        <span className="list-row__body">
          <span className="list-row__title">{title}</span>
          {detail && <span className="list-row__detail">{detail}</span>}
        </span>
        {aside && <span className="list-row__aside">{aside}</span>}
      </button>
      {trailing}
    </li>
  );
}
