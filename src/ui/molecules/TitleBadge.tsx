import type { ReactNode } from "react";
import { Stroke } from "../art/Stroke";

interface TitleBadgeProps {
  name: string;
  mark?: ReactNode;
  subtitle?: ReactNode;
  /** Partie du recueil ou du livre, au-dessus du titre. */
  part?: string;
  section?: string;
}

/** Titre commun à tout ce qui se lit : chant, passage, dimanche, office. */
export function TitleBadge({ name, mark, subtitle, part, section }: TitleBadgeProps) {
  return (
    <header className="title-badge">
      {part && <p className="title-badge__part">{part}</p>}
      {section && <p className="title-badge__section">{section}</p>}
      <div className="title-badge__title">
        <span>{name}</span>
        {mark !== undefined && <span className="title-badge__mark">{mark}</span>}
      </div>
      <Stroke shape="brush" />
      {subtitle && (
        <p className="title-badge__subtitle">
          <Stroke shape="wave" />
          {subtitle}
        </p>
      )}
    </header>
  );
}
