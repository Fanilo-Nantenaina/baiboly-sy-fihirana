import { useSettings } from "../../application/settings/store";
import type { Hymn } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { StanzaBlock } from "../molecules/StanzaBlock";

export function HymnView({ hymn }: { hymn: Hymn }) {
  const { refrainEveryStanza } = useSettings().settings.reading;
  const firstRefrain = hymn.stanzas.find((stanza) => stanza.refrain_after)?.n;
  return (
    <article className="hymn">
      <Heading
        level={2}
        subtitle={[hymn.hymnal_name, hymn.title, hymn.note].filter(Boolean).join(" · ")}
      >
        {hymn.number}. {hymn.first_line}
      </Heading>
      {hymn.stanzas.map((stanza) => (
        <div key={stanza.n}>
          <StanzaBlock label={String(stanza.n)} lines={stanza.lines} />
          {stanza.refrain_after &&
            hymn.refrain &&
            (refrainEveryStanza || stanza.n === firstRefrain) && (
              <StanzaBlock label="Fiv." lines={hymn.refrain} refrain />
            )}
        </div>
      ))}
    </article>
  );
}
