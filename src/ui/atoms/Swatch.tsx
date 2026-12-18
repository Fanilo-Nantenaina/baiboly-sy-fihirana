interface SwatchProps {
  label: string;
  light: string;
  dark: string;
  selected: boolean;
  onSelect: (element: HTMLButtonElement) => void;
}

export function Swatch({ label, light, dark, selected, onSelect }: SwatchProps) {
  return (
    <button
      type="button"
      className="swatch"
      aria-pressed={selected}
      onClick={(event) => onSelect(event.currentTarget)}
    >
      <span
        className="swatch__colors"
        style={{ background: `linear-gradient(135deg, ${light} 50%, ${dark} 50%)` }}
      />
      <span className="swatch__label">{label}</span>
    </button>
  );
}
