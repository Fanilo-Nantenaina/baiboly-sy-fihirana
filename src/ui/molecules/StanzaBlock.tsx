interface StanzaBlockProps {
  label: string;
  lines: string[];
  refrain?: boolean;
}

export function StanzaBlock({ label, lines, refrain = false }: StanzaBlockProps) {
  return (
    <section
      className={refrain ? "stanza stanza--refrain" : "stanza"}
      aria-label={refrain ? label : `Andininy ${label}`}
    >
      <span className="stanza__label" aria-hidden="true">
        {label}
      </span>
      {lines.map((line, index) => (
        <p key={index} className="stanza__line">
          {line}
        </p>
      ))}
    </section>
  );
}
