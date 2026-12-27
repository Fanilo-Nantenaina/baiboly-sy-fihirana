import type { ReactNode } from "react";

interface ContentCardProps {
  /** Ce que la carte contient, en petit au-dessus. */
  label?: ReactNode;
  children: ReactNode;
}

export function ContentCard({ label, children }: ContentCardProps) {
  return (
    <section className="content-card">
      {label && <span className="content-card__label">{label}</span>}
      {children}
    </section>
  );
}
