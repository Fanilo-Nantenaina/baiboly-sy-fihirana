import { ContentCard } from "../atoms/ContentCard";

interface StanzaBlockProps {
  label: string;
  lines: string[];
  refrain?: boolean;
}

export function StanzaBlock({ label, lines, refrain = false }: StanzaBlockProps) {
  return (
    <ContentCard
      label={label}
      name={refrain ? label : `Andininy ${label}`}
      tone={refrain ? "accent" : "plain"}
    >
      {lines.map((line, index) => (
        <p key={index} className="stanza__line">
          {line}
        </p>
      ))}
    </ContentCard>
  );
}
