export function HymnBadge({ hymnal, number }: { hymnal: string; number: number }) {
  return (
    <div className="hymn-badge">
      <span>{hymnal}</span>
      <span className="hymn-badge__number">{number}</span>
    </div>
  );
}
