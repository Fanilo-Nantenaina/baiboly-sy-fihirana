import type { ReactNode } from "react";

interface ContentCardProps {
  /** Étiquette posée sur le bord : numéro de strophe, voix, nature de la lecture. */
  label?: ReactNode;
  name?: string;
  tone?: "plain" | "accent";
  children: ReactNode;
}

export function ContentCard({ label, name, tone = "plain", children }: ContentCardProps) {
  return (
    <section className="content-card" data-tone={tone} data-labelled={!!label} aria-label={name}>
      {label && (
        <span className="content-card__label" aria-hidden={name ? true : undefined}>
          {label}
        </span>
      )}
      {children}
    </section>
  );
}
