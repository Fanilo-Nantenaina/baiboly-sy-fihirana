import { useSettings } from "../../application/settings/store";
import type { Hymn } from "../../domain/types";
import { StanzaBlock } from "../molecules/StanzaBlock";
import { TitleBadge } from "../molecules/TitleBadge";

interface HymnViewProps {
  hymn: Hymn;
  /** Strophes à chanter ; absent, le chant entier. */
  only?: number[];
}

export function HymnView({ hymn, only }: HymnViewProps) {
  const { refrainEveryStanza } = useSettings().settings.reading;
  const { hymnal_name, mark, first_line, section, title, subtitle, note } = hymn;
  const stanzas = only ? hymn.stanzas.filter(({ n }) => only.includes(n)) : hymn.stanzas;
  const firstRefrain = hymn.refrain_first
    ? undefined
    : stanzas.findIndex((stanza) => stanza.refrain_after);
  const refrain = hymn.refrain && <StanzaBlock label="Fiverenana" lines={hymn.refrain} refrain />;
  return (
    <article className="hymn">
      <h2 className="visually-hidden">
        {mark}. {first_line}
      </h2>
      <TitleBadge
        name={hymnal_name}
        mark={mark}
        subtitle={subtitle}
        part={section?.title ? section.part : undefined}
        section={section?.title ?? section?.part}
      />
      {title && <p className="summary summary--centered">{title}</p>}
      {note && <p className="hymn__note">{note}</p>}
      {hymn.refrain_first && refrain}
      {stanzas.map((stanza, index) => (
        <div key={index}>
          {stanza.heading && <h3 className="summary summary--centered">{stanza.heading}</h3>}
          <StanzaBlock label={stanza.n > 0 ? String(stanza.n) : undefined} lines={stanza.lines} />
          {stanza.refrain_after && (refrainEveryStanza || index === firstRefrain) && refrain}
        </div>
      ))}
    </article>
  );
}
