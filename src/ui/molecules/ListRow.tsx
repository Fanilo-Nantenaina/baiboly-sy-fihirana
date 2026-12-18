import type { ReactNode } from "react";

interface ListRowProps {
  lead?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  onSelect: () => void;
}

export function ListRow({ lead, title, detail, onSelect }: ListRowProps) {
  return (
    <li>
      <button type="button" className="list-row" onClick={onSelect}>
        {lead !== undefined && <span className="list-row__lead">{lead}</span>}
        <span className="list-row__body">
          <span className="list-row__title">{title}</span>
          {detail && <span className="list-row__detail">{detail}</span>}
        </span>
      </button>
    </li>
  );
}
