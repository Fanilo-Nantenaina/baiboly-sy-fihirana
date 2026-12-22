import { useSettings } from "../../application/settings/store";
import type { Hymn } from "../../domain/types";
import { HymnSectionTitle } from "../molecules/HymnSectionTitle";
import { HymnBadge } from "../molecules/HymnBadge";
import { StanzaBlock } from "../molecules/StanzaBlock";

export function HymnView({ hymn }: { hymn: Hymn }) {
  const { refrainEveryStanza } = useSettings().settings.reading;
  const firstRefrain = hymn.stanzas.find((stanza) => stanza.refrain_after)?.n;
  return (
    <article className="hymn">
      <h2 className="visually-hidden">
        {hymn.number}. {hymn.first_line}
      </h2>
      {hymn.section && <HymnSectionTitle section={hymn.section} />}
      {hymn.title && <p className="hymn__title">{hymn.title}</p>}
      <HymnBadge hymnal={hymn.hymnal_name} number={hymn.number} subtitle={hymn.subtitle} />
      {hymn.note && <p className="hymn__note">{hymn.note}</p>}
      {hymn.stanzas.map((stanza) => (
        <div key={stanza.n}>
          {stanza.heading && <h3 className="hymn__heading">{stanza.heading}</h3>}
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
