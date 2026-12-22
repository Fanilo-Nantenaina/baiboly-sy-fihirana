import { useSettings } from "../../application/settings/store";
import type { Hymn } from "../../domain/types";
import { StanzaBlock } from "../molecules/StanzaBlock";
import { TitleBadge } from "../molecules/TitleBadge";

export function HymnView({ hymn }: { hymn: Hymn }) {
  const { refrainEveryStanza } = useSettings().settings.reading;
  const { hymnal_name, number, first_line, section, title, subtitle, note } = hymn;
  const firstRefrain = hymn.stanzas.find((stanza) => stanza.refrain_after)?.n;
  return (
    <article className="hymn">
      <h2 className="visually-hidden">
        {number}. {first_line}
      </h2>
      <TitleBadge
        name={hymnal_name}
        mark={number}
        subtitle={subtitle}
        part={section?.title ? section.part : undefined}
        section={section?.title ?? section?.part}
      />
      {title && <p className="summary summary--centered">{title}</p>}
      {note && <p className="hymn__note">{note}</p>}
      {hymn.stanzas.map((stanza) => (
        <div key={stanza.n}>
          {stanza.heading && <h3 className="summary summary--centered">{stanza.heading}</h3>}
          <StanzaBlock label={String(stanza.n)} lines={stanza.lines} />
          {stanza.refrain_after &&
            hymn.refrain &&
            (refrainEveryStanza || stanza.n === firstRefrain) && (
              <StanzaBlock label="Fiverenana" lines={hymn.refrain} refrain />
            )}
        </div>
      ))}
    </article>
  );
}
