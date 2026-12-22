import { ContentCard } from "../atoms/ContentCard";

interface StanzaBlockProps {
  label?: string;
  lines: string[];
  refrain?: boolean;
}

export function StanzaBlock({ label, lines, refrain = false }: StanzaBlockProps) {
  const text = lines.map((line, index) => (
    <p key={index} className="stanza__line">
      {line}
    </p>
  ));
  if (!refrain) {
    return (
      <ContentCard label={label} name={label && `Andininy ${label}`}>
        {text}
      </ContentCard>
    );
  }
  return (
    <section className="refrain" aria-label={label}>
      <span className="refrain__label" aria-hidden>
        {label}
      </span>
      {text}
    </section>
  );
}
