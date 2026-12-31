import { CONTENT_LANGUAGE } from "../../domain/language";
import { useWords } from "../../application/language/store";
import { useSettings } from "../../application/settings/store";
import { hymnNote, stanzaNote } from "../../domain/hymnNote";
import type { Hymn } from "../../domain/types";
import { StanzaBlock } from "../molecules/StanzaBlock";
import { TitleBadge } from "../molecules/TitleBadge";

interface HymnViewProps {
  hymn: Hymn;
  /** Strophes à chanter ; absent, le chant entier. */
  only?: number[];
}

function StanzaNote({ text }: { text: string | null }) {
  return text && <p className="hymn__note hymn__note--stanza">{text}</p>;
}

export function HymnView({ hymn, only }: HymnViewProps) {
  const words = useWords();
  const { refrainEveryStanza } = useSettings().settings.reading;
  const { hymnal_name, mark, first_line, section, title, subtitle } = hymn;
  const stanzas = only ? hymn.stanzas.filter(({ n }) => only.includes(n)) : hymn.stanzas;
  const note = hymnNote(hymn);
  const firstRefrain = hymn.refrain_first
    ? undefined
    : stanzas.findIndex((stanza) => stanza.refrain_after);
  const refrain = hymn.refrain && (
    <StanzaBlock label={words.hymns.refrain} lines={hymn.refrain} refrain />
  );
  return (
    <article className="hymn" lang={CONTENT_LANGUAGE}>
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
      {title && <p className="summary summary--lead">{title}</p>}
      {note && <p className="hymn__note">{note}</p>}
      {hymn.refrain_first && refrain}
      {stanzas.map((stanza, index) => (
        <div key={index}>
          {stanza.heading && <h3 className="summary">{stanza.heading}</h3>}
          <StanzaBlock label={stanza.n > 0 ? String(stanza.n) : undefined} lines={stanza.lines} />
          <StanzaNote text={stanzaNote(hymn, stanza)} />
          {stanza.refrain_after && (refrainEveryStanza || index === firstRefrain) && refrain}
        </div>
      ))}
    </article>
  );
}
