import type { CSSProperties } from "react";

interface SwatchProps {
  label: string;
  light: string;
  dark: string;
  warm: string;
  selected: boolean;
  onSelect: (element: HTMLButtonElement) => void;
}

export function Swatch({ label, light, dark, warm, selected, onSelect }: SwatchProps) {
  const colors = { "--day": light, "--night": dark, "--glow": warm } as CSSProperties;
  return (
    <button
      type="button"
      className="swatch"
      aria-pressed={selected}
      onClick={(event) => onSelect(event.currentTarget)}
    >
      <span className="swatch__colors" style={colors} />
      <span className="swatch__label">{label}</span>
    </button>
  );
}
