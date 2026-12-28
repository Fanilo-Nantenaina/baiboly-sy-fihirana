import { useWords } from "../../application/language/store";

interface StanzaBlockProps {
  label?: string;
  lines: string[];
  refrain?: boolean;
}

export function StanzaBlock({ label, lines, refrain = false }: StanzaBlockProps) {
  const { hymns } = useWords();
  const text = lines.map((line, index) => (
    <p key={index} className="stanza__line">
      {line}
    </p>
  ));
  if (refrain) {
    return (
      <section className="refrain" aria-label={label}>
        <span className="refrain__label" aria-hidden>
          {label}
        </span>
        {text}
      </section>
    );
  }
  return (
    <section className="stanza" data-numbered={!!label} aria-label={label && hymns.stanza(label)}>
      {label && (
        <span className="stanza__number" aria-hidden>
          {label}
        </span>
      )}
      {text}
    </section>
  );
}
