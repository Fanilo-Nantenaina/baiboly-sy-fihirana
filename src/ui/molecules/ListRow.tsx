import type { ReactNode } from "react";

interface ListRowProps {
  lead?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  trailing?: ReactNode;
  onSelect: () => void;
}

export function ListRow({ lead, title, detail, trailing, onSelect }: ListRowProps) {
  return (
    <li className="list-item">
      <button type="button" className="list-row" onClick={onSelect}>
        {lead !== undefined && <span className="list-row__lead">{lead}</span>}
        <span className="list-row__body">
          <span className="list-row__title">{title}</span>
          {detail && <span className="list-row__detail">{detail}</span>}
        </span>
      </button>
      {trailing}
    </li>
  );
}
