import type { ReactNode } from "react";
import { Stroke } from "../art/Stroke";

interface HeadingProps {
  level?: 1 | 2 | 3;
  children: ReactNode;
  subtitle?: ReactNode;
  /** La suite défile vers la droite : une flèche y mène au lieu du trait. */
  leads?: boolean;
}

export function Heading({ level = 2, children, subtitle, leads = false }: HeadingProps) {
  const Tag = `h${level}` as const;
  return (
    <header className="heading">
      <Tag>
        {children}
        {leads && <Stroke shape="arrow" />}
      </Tag>
      {!leads && <Stroke shape="brush" />}
      {subtitle && <p className="heading__subtitle">{subtitle}</p>}
    </header>
  );
}
