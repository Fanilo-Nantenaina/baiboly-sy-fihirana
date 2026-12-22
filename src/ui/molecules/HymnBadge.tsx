interface HymnBadgeProps {
  hymnal: string;
  number: number;
  subtitle: string | null;
}

export function HymnBadge({ hymnal, number, subtitle }: HymnBadgeProps) {
  return (
    <div className="hymn-badge">
      <div className="hymn-badge__title">
        <span>{hymnal}</span>
        <span className="hymn-badge__number">{number}</span>
      </div>
      {subtitle && <p className="hymn-badge__subtitle">{subtitle}</p>}
    </div>
  );
}
