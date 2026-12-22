import type { ReactNode } from "react";

export interface LinkCardProps {
  mark: ReactNode;
  title: string;
  detail?: string;
  onSelect: () => void;
}

export function LinkCard({ mark, title, detail, onSelect }: LinkCardProps) {
  return (
    <button type="button" className="link-card" onClick={onSelect}>
      <span className="link-card__mark">{mark}</span>
      <span className="link-card__title">{title}</span>
      {detail && <span className="link-card__detail">{detail}</span>}
    </button>
  );
}
