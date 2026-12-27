import { GLYPHS, type IconName } from "./glyphs";

export type { IconName };

interface IconProps {
  name: IconName;
  label?: string;
  /** Aplat de couleur glissé sous le trait, comme une gravure encrée à la main. */
  inked?: boolean;
}

export function Icon({ name, label, inked = false }: IconProps) {
  const { line, wash, solid } = GLYPHS[name];
  return (
    <svg
      className={inked ? "icon icon--inked" : "icon"}
      viewBox="0 0 24 24"
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
    >
      {label && <title>{label}</title>}
      {inked && wash && <path className="icon__wash" d={wash} />}
      <path className="icon__line" d={line} fill={solid ? "currentColor" : "none"} />
    </svg>
  );
}
