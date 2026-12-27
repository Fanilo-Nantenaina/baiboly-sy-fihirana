import type { ReactNode } from "react";
import { Landscape } from "../art/Landscape";

interface EmptyStateProps {
  /** Quelques mots manuscrits sous le paysage. */
  words: string;
  children: ReactNode;
}

/** Page encore vide : un paysage, et ce qui viendra la remplir. */
export function EmptyState({ words, children }: EmptyStateProps) {
  return (
    <div className="empty" role="status">
      <Landscape />
      <span className="empty__hand">{words}</span>
      <p className="empty__text">{children}</p>
    </div>
  );
}
